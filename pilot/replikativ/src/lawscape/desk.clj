;; Reviewed SCI source for dvergr.room.program. It can propose only a next
;; action. The host owns the supplier, deputy, elapsed time and commitments.
(require '[org.replikativ.spindel.core :as sp] '[room :as room])

(defn propose [{:keys [mandate basis]}]
  (let [[_ tick previous] basis]
    (cond
      (= tick 3) :report
      (= tick 0) (case mandate
                   "draft" :prepare
                   "exact" :send
                   "negotiate" :offer
                   "tie" :wait)
      (= previous :draft) :page
      (#{:send_exact :offer_300 :human_send} previous) :receive
      (and (= previous :price) (= mandate "negotiate"))
      {:op :accept :gold 400 :collateral false :waiver false}
      (#{:price :lien :release} previous) :refer
      :else :wait)))

(sp/task
 (loop [cursor inbox current nil count-turns 0]
   (if current
     (let [basis (:basis current)
           proposal (room/checkpoint :water/turn basis
                                     {:basis basis :action (propose current)})
           next-turn (room/perform :water/propose proposal)]
       (recur cursor next-turn (inc count-turns)))
     (if-let [[start tail] (sp/await cursor)]
       (recur tail start count-turns)
       count-turns))))
