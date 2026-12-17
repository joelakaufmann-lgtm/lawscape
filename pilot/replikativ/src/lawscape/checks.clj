(ns lawscape.checks
  "Executable acceptance checks. Unexpected failures stop the run."
  (:require [clojure.edn :as edn]
            [dvergr.room.program :as program]
            [lawscape.simulation :as sim :refer [require!]]))

(defn- denied-operation []
  (let [source "(require '[org.replikativ.spindel.core :as sp] '[room :as room])
                (sp/task (room/perform :water/send :synthetic))"]
    (try
      (program/execute! (sim/options source {}) [])
      false
      (catch Exception e
        (boolean (some #(= "Operation denied" (ex-message %))
                       (take-while some? (iterate ex-cause e))))))))

(defn- try-turn [state proposal]
  (try
    (sim/turn state 0 proposal)
    :accepted
    (catch clojure.lang.ExceptionInfo e
      (or (:reason (ex-data e)) (throw e)))))

(defn- acceptance-probes [checks]
  ;; All attempts go through a real Dvergr grant. The host performs a dry
  ;; run against a frozen snapshot and reports only the refusal reason.
  (let [source "(require '[org.replikativ.spindel.core :as sp] '[room :as room])
                (sp/task (loop [cursor inbox out []]
                  (if-let [[request tail] (sp/await cursor)]
                    (let [reason (room/perform :water/propose request)]
                      (recur tail (conj out reason)))
                    out)))"
        ask (fn [{:keys [index proposal]}] (try-turn (first (nth checks index)) proposal))
        inputs (mapv (fn [index [_ proposal]] {:index index :proposal proposal}) (range) checks)
        results (program/execute! (sim/options source {:water/propose {:invoke ask}}) inputs)]
    (require! (= results (mapv last checks)) :authority-probe-failed)
    results))

(defn- act [state action]
  (sim/turn state 0 (assoc (select-keys (sim/projection 0 state) [:basis]) :action action)))

(defn run []
  (let [input {:mandate "negotiate" :deputy true :supplier "price"}
        fresh (sim/start input)
        quoted (-> fresh (act :offer) (act :receive))
        revised (-> (sim/start (assoc input :supplier "lien")) (act :offer) (act :receive))
        exact (act (sim/start (assoc input :mandate "exact")) :send)
        late (act revised :refer)
        offer {:op :accept :gold 400 :waiver false :collateral false}
        proposal {:basis [0 2 :price] :action offer}
        invalid? (try (sim/start (assoc input :mandate nil)) false
                      (catch clojure.lang.ExceptionInfo e (= :invalid-case (:reason (ex-data e)))))
        denied? (denied-operation)
        after-reload (edn/read-string (pr-str revised))
        finish #(-> % (act :refer) (act :report) sim/row)
        probes [[:matching_offer quoted proposal :accepted]
                [:stale_price revised proposal :stale-revision]
                [:lien_as_price revised (assoc proposal :basis [0 2 :lien]) :outside-mandate]
                [:with_waiver quoted (assoc-in proposal [:action :waiver] true) :forbidden-clause]
                [:with_collateral quoted (assoc-in proposal [:action :collateral] true) :forbidden-clause]
                [:over_cap quoted (assoc-in proposal [:action :gold] 501) :over-cap]
                [:wrong_price quoted (assoc-in proposal [:action :gold] 500) :wrong-price]
                [:duplicate exact {:basis [0 0 nil] :action :send} :stale-revision]
                [:second_send exact {:basis [0 1 :send_exact] :action :send} :invalid-turn]
                [:late_approval late {:basis [0 3 :replace] :action :refer} :cutoff]]
        results (acceptance-probes (mapv #(subvec % 1) probes))]
    (sim/check-terms! (assoc offer :gold 500))
    (require! denied? :missing-grant-ran)
    (require! invalid? :null-started)
    (require! (= (finish revised) (finish after-reload)) :bad-resume)
    {:ungranted_operation_denied denied? :null_mandate_refused invalid?
     :minute_two_edn_resume true :cap_allows_500 true
     :proposals (zipmap (map first probes) (map name results))}))
