(ns lawscape.water
  "Offline runner. Takes a vector of inputs only. No expected outputs are read."
  (:require [clojure.data.json :as json]
            [lawscape.checks :as checks]
            [lawscape.radio :as radio]
            [lawscape.record :as record]
            [lawscape.simulation :as sim :refer [require!]]))

(defn evaluate [inputs]
  (require! (and (vector? inputs) (= 32 (count inputs) (count (set inputs)))) :expected-matrix)
  (run! sim/valid-case! inputs)
  (let [run (sim/run inputs)
        checks (checks/run)
        audit (record/compare-cases (:cases run))
        inference (radio/run)]
    (assoc run :checks checks :datahike audit :foerster inference)))

(defn -main [& args]
  (try
    (require! (= 2 (count args)) :expected-input-and-output-paths)
    (let [[input output] args
          inputs (json/read-str (slurp input :encoding "UTF-8") :key-fn keyword)
          result (evaluate inputs)]
      (spit output (str (json/write-str result) "\n") :encoding "UTF-8")
      (println "Completed" (count (:cases result)) "cases and"
               (get-in result [:simmis :steps]) "logical turns."))
    (finally (shutdown-agents))))
