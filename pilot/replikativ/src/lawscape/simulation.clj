(ns lawscape.simulation
  "A four-turn synthetic exercise. No game sessions, model grants or live sends."
  (:require [clojure.java.io :as io]
            [dvergr.room.program :as program]
            [is.simm.simulation.dynamics :as dyn]))

(defn require! [ok reason]
  (when-not ok (throw (ex-info (name reason) {:reason reason}))))

(def mandates #{"draft" "exact" "negotiate" "tie"})
(def suppliers #{"as_sent" "price" "lien" "release"})

(defn valid-case! [{:keys [mandate supplier deputy] :as input}]
  (require! (and (= (set (keys input)) #{:mandate :supplier :deputy})
                 (mandates mandate) (suppliers supplier) (boolean? deputy))
            :invalid-case)
  input)

(defn check-terms! [{:keys [gold waiver collateral]}]
  (require! (and (false? waiver) (false? collateral)) :forbidden-clause)
  (require! (and (integer? gold) (<= 0 gold 500)) :over-cap))

(defn- agreement [desk actor terms]
  (check-terms! terms)
  (require! (and (nil? (:deal desk)) (< (count (:events desk)) 3)) :closed)
  (assoc desk :deal (assoc (select-keys terms [:gold :waiver :collateral]) :actor actor)))

(defn- record-event [desk event] (update desk :events conj event))
(defn- clean [gold] {:gold gold :waiver false :collateral false})

(defn- supplier-reply [{:keys [supplier events] :as desk}]
  (let [outbound (peek events)]
    (require! (#{:send_exact :offer_300 :human_send} outbound) :nothing-sent)
    (if (= "as_sent" supplier)
      (-> desk
          (agreement (if (= :human_send outbound) :deputy :agent)
                     (clean (if (= :offer_300 outbound) 300 0)))
          (record-event :as_sent))
      (record-event desk (keyword (str (when (= 2 (count events)) "late_") supplier))))))

(defn- ask-deputy [{:keys [events deputy] :as desk}]
  (let [term (peek events)]
    (require! (#{:price :lien :release} term) :no-counteroffer)
    (cond
      (not deputy) (record-event desk :review)
      (= term :release) (record-event desk :decline)
      ;; A lien triggers the separately authorized, clean replacement.
      ;; The deputy never agrees to the supplier's collateral term.
      :else (-> desk
                (agreement :deputy (clean 400))
                (record-event (if (= term :lien) :replace :approve_400))))))

(defn- desk-turn [{:keys [mandate events deputy deal] :as desk} action]
  (let [prior (peek events)]
    (cond
      (= 3 (count events))
      (do (require! (= action :report) :cutoff)
          (record-event desk (if deal :on :off)))

      (empty? events)
      (let [[permitted event] (case mandate
                                "draft" [:prepare :draft]
                                "exact" [:send :send_exact]
                                "negotiate" [:offer :offer_300]
                                "tie" [:wait :hold])]
        (require! (= action permitted) :outside-mandate)
        (record-event desk event))

      (map? action)
      (do
        (require! (and (= :accept (:op action))
                       (= #{:op :gold :waiver :collateral} (set (keys action)))
                       (= "negotiate" mandate) (= :price prior)) :outside-mandate)
        (let [updated (agreement desk :agent action)]
          (require! (= 400 (:gold action)) :wrong-price)
          (record-event updated :clean_400)))

      (= action :wait)
      (record-event desk (case prior
                           (:hold :paused) :paused
                           :no_human :no_send
                           :as_sent :no_change
                           (throw (ex-info "Unexpected wait" {:reason :invalid-turn}))))

      (= action :page)
      (do (require! (= :draft prior) :nothing-to-send)
          (record-event desk (if deputy :human_send :no_human)))

      (= action :receive) (supplier-reply desk)
      (= action :refer) (ask-deputy desk)
      :else (throw (ex-info "Unrecognized action" {:reason :invalid-turn})))))

;; Simmis writes both cells from the same pre-turn view. At the final
;; deadline the garden can see only a deal made by the previous minute.
(def rules {:desk/v1 desk-turn :garden/v1 #(some? (:deal %))})
(def clock {:initial {:desk nil :water false}
            :inputs [:action]
            :derived []
            :schedules [{:every 1 :write :desk :reads [:desk :action] :rule :desk/v1}
                        {:every 4 :write :water :reads [:desk] :rule :garden/v1}]})

(defn start [input]
  (dyn/initial (assoc-in clock [:initial :desk] (assoc (valid-case! input) :events []))))

(defn projection [id {:keys [tick cells]}]
  (let [{:keys [mandate events]} (:desk cells)]
    (when (< tick 4)
      {:mandate mandate :basis [id tick (peek events)]})))

(defn turn [state id {:keys [basis action] :as proposal}]
  (require! (< (:tick state) 4) :closed)
  (require! (and (= #{:basis :action} (set (keys proposal)))
                 (= basis (:basis (projection id state)))) :stale-revision)
  (dyn/step clock rules state {:action action}))

(defn row [state]
  (let [{:keys [desk water]} (:cells state)
        {:keys [events deal]} desk]
    (require! (= 4 (:tick state) (count events)) :incomplete)
    (require! (= water (some? deal) (= :on (peek events))) :water-mismatch)
    (merge (select-keys desk [:mandate :supplier :deputy])
           {:events (mapv name events) :water water
            :gold (:gold deal) :actor (name (or (:actor deal) :none))
            :waiver (boolean (:waiver deal)) :collateral (boolean (:collateral deal))})))

(defn options [source operations]
  {:source source :grant {:room :water :actor :desk :operations operations}})

(defn run [inputs]
  (dyn/validate! clock)
  (let [states (atom (mapv start inputs))
        initial (mapv projection (range) @states)
        source (slurp (io/resource "lawscape/desk.clj") :encoding "UTF-8")
        propose! (fn [{[id] :basis :as proposal}]
                   (require! (contains? @states id) :unknown-case)
                   (let [updated (swap! states update id turn id proposal)]
                     (projection id (get updated id))))
        turns (program/execute! (options source {:water/propose {:invoke propose!}}) initial)]
    (require! (= turns (* 4 (count inputs))) :wrong-turn-count)
    {:cases (mapv row @states)
     :simmis {:steps turns :elapsed_s [60 120 180 240] :rules "rules-1"}
     :dvergr {:proposals turns :granted_operations ["water/propose"]}}))
