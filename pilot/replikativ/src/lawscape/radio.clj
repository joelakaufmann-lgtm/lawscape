(ns lawscape.radio
  "One binary latent variable, one observation and one likelihood factor."
  (:require [lawscape.simulation :refer [require!]]
            [org.replikativ.foerster.core :as f]
            [org.replikativ.foerster.dist :as dist]
            [org.replikativ.foerster.measure :as m]
            [org.replikativ.foerster.weights :as weights]
            [org.replikativ.spindel.core :as sp]))

(def particles 512)
(def prior (dist/categorical [[:reachable 0.5] [:away 0.5]]))

(defn- model [ping?]
  (fn []
    (sp/task
     (let [reachable (= :reachable (f/sample prior :id :deputy))
           p (if (= reachable ping?) 0.8 0.2)]
       (f/factor (Math/log p) :id :one-signal :barrier true)
       reachable))))

(defn estimate [seed ping?]
  (let [world (sp/world)
        opts {:seed seed :genealogy? true :resampling :systematic
              :world-policy :fresh :resample-threshold 1.0}]
    (try
      (sp/with-world world
        (let [sample (sp/value (f/smc-infer (model ping?) particles opts) 60000 nil)
              _ (require! sample :inference-timeout)
              contexts (m/get-contexts sample)
              ws (weights/normalize (m/get-log-weights sample))
              p (reduce + (map (fn [c w] (if (:result c) w 0.0)) contexts ws))
              {:keys [ess ancestors resampled?]} (first (:history sample))]
          (require! (and (= 1 (count (:history sample))) resampled?
                         (= particles (count contexts) (count ancestors))) :missing-genealogy)
          {:seed seed :estimate p :ess ess :distinct_parents (count (set ancestors))
           :ancestors ancestors :abs_error (abs (- p (if ping? 0.8 0.2)))}))
      (finally (sp/release-world! world)))))

(defn- evaluate [ping?]
  (let [runs (mapv #(estimate % ping?) (range 1 21))
        worst (apply max-key :abs_error runs)
        mean-error (/ (reduce + (map :abs_error runs)) (count runs))]
    {:exact (if ping? 0.8 0.2) :particles particles :runs runs
     :mean_absolute_error mean-error :below_target (< mean-error 0.03)
     :worst (select-keys worst [:seed :estimate :abs_error])}))

(defn run [] {:ping (evaluate true) :silent (evaluate false)})
