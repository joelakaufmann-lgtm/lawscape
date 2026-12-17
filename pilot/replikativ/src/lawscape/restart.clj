(ns lawscape.restart
  "Optional two-process check for a clean handoff of synthetic Simmis state.
  Persist only immutable cells and tick. No running interpreter is serialized."
  (:require [clojure.data.json :as json]
            [clojure.edn :as edn]
            [clojure.java.io :as io]
            [datahike.api :as d]
            [lawscape.simulation :as sim :refer [require!]]))

(def inputs
  (mapv #(hash-map :mandate "exact" :supplier "lien" :deputy %) [false true]))

(defn- request [state id action]
  {:basis (:basis (sim/projection id state)) :action action})

(defn- advance [state id action]
  (sim/turn state id (request state id action)))

(defn- minute-two [id input]
  (-> (sim/start input) (advance id :send) (advance id :receive)))

(defn- snapshots [db]
  (let [rows (d/q '[:find ?id ?snapshot
                    :where [?e :water/version "rules-1"]
                           [?e :water/index ?id]
                           [?e :water/body ?snapshot]] db)]
    (require! (= [0 1] (sort (map first rows))) :unexpected-snapshots)
    (mapv (comp edn/read-string second) (sort-by first rows))))

(defn- write! [conn]
  (let [pair (mapv minute-two (range) inputs)]
    (d/transact conn (mapv (fn [id state]
                             {:db/id (- (inc id)) :water/version "rules-1"
                              :water/index id :water/body (pr-str state)})
                           (range) pair))
    (require! (= pair (snapshots @conn)) :write-mismatch)
    {:phase "write" :snapshots (count pair) :elapsed_s 120}))

(defn- refusal! [state id proposal reason]
  (let [actual (try (sim/turn state id proposal) :accepted
                    (catch clojure.lang.ExceptionInfo e (:reason (ex-data e))))]
    (require! (= reason actual) :wrong-refusal)))

(defn- finish [id state]
  (let [referral (request state id :refer)
        take-price (request state id {:op :accept :gold 400 :collateral false :waiver false})]
    ;; A now-stale price approval and a fabricated fresh one must both fail.
    (refusal! state id (assoc take-price :basis [id 2 :price]) :stale-revision)
    (refusal! state id take-price :outside-mandate)
    (let [next-state (sim/turn state id referral)]
      (refusal! next-state id referral :stale-revision)
      (sim/row (advance next-state id :report)))))

(defn- reopen! [conn]
  (let [pair (snapshots @conn)
        _ (require! (= pair (mapv minute-two (range) inputs)) :checkpoint-drift)
        resumed (mapv finish (range) pair)
        uninterrupted (:cases (sim/run inputs))]
    (require! (= resumed uninterrupted) :restart-diverged)
    (require! (= [[false nil "none"] [true 400 "deputy"]]
                 (mapv (juxt :water :gold :actor) resumed)) :wrong-agreement)
    (require! (= pair (snapshots @conn)) :checkpoint-mutated)
    {:phase "reopen" :elapsed_s 240 :matches_uninterrupted true
     :stale_price_refused 2 :unauthorized_price_refused 2 :duplicate_referral_refused 2
     :base_unchanged true :cases resumed}))

(defn -main [phase directory]
  (try
    (let [path (.getCanonicalPath (io/file directory))
          write? (= phase "write")
          cfg {:store {:backend :file :path path
                        :id (java.util.UUID/nameUUIDFromBytes (.getBytes path "UTF-8"))}
               :schema-flexibility :read :keep-history? false :value-caps :default}]
      (require! (#{"write" "reopen"} phase) :expected-write-or-reopen)
      (when write?
        (require! (not (.exists (io/file path))) :use-new-store-path)
        (d/create-database cfg))
      (require! (d/database-exists? cfg) :missing-store)
      (let [conn (d/connect cfg)
            result (try (if write? (write! conn) (reopen! conn))
                        (finally (d/release conn)))]
        (println (json/write-str result))))
    (finally (shutdown-agents))))
