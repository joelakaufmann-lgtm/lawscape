(ns lawscape.record
  "Compare each replay at the same immutable baseline in an ephemeral database."
  (:require [datahike.api :as d]
            [lawscape.simulation :refer [require!]]))

(defn- timeline [db]
  (->> (d/q '[:find ?tick ?event
              :where [?e :turn/time ?tick] [?e :turn/event ?event]] db)
       (sort-by first)
       (mapv second)))

(defn- branch [base {:keys [mandate supplier deputy events]}]
  (let [tx (mapv (fn [n event] {:db/id (- n) :turn/time (* 60 n) :turn/event event})
                 (range 1 5) events)
        next-db (d/db-with base tx)
        observed (timeline next-db)]
    (require! (= observed events) :db-roundtrip)
    [[mandate supplier deputy] observed]))

(defn compare-cases [cases]
  (let [cfg {:store {:backend :memory :id (random-uuid)}
             :schema-flexibility :read :keep-history? false :value-caps :default}]
    (d/create-database cfg)
    (try
      (let [conn (d/connect cfg)]
        (try
          (d/transact conn [{:db/id -1 :exercise/version "rules-1"}])
          (let [base @conn
                traces (into {} (map #(branch base %) cases))
                pair (mapv #(traces ["exact" "lien" %]) [false true])
                delta (first (keep-indexed (fn [i [a b]] (when (not= a b) (* 60 (inc i))))
                                           (apply map vector pair)))
                unchanged (and (= base @conn) (empty? (timeline base)) (empty? (timeline @conn)))]
            (require! unchanged :base-mutated)
            (require! (= 180 delta) :wrong-divergence)
            {:db_with_count (count traces) :base_unchanged unchanged
             :exact_lien {:away (first pair) :present (second pair) :first_difference_s delta}})
          (finally (d/release conn))))
      (finally (d/delete-database cfg)))))
