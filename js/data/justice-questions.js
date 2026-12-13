// Local examples. Each pair changes a fact or asks a second question.
// Fictional arguments stay separate from the attributed passages.
export const JUSTICE_QUESTIONS = {
  "scj-115": {
    "turns": [
      {
        "q": "Did Moody protect every algorithm that ranks posts?",
        "a": "Barrett left open how the First Amendment applies to software that predicts what a reader might like. She distinguished it from software that carries out an editor’s express choice to exclude a message.",
        "passage": "algorithm"
      },
      {
        "q": "Why did Barrett suggest a narrower challenge in Moody?",
        "a": "Barrett joined the Court. She explained that a challenge to the law as applied to a particular service, such as a news feed, would allow closer study of that service’s editorial decisions.",
        "passage": "scope"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if an AI picks the front page of a newspaper on Mars?",
        "a": "I would argue that the key question is who chose what belongs on the front page. An AI that carries out an editor’s selections looks like an editorial tool. A system that simply predicts clicks makes that argument harder.",
        "passage": "algorithm"
      },
      {
        "q": "What if newspaper editors tell the AI to remove every campaign ad?",
        "a": "I would argue that the editors made the expressive choice when they excluded campaign ads. The AI finds and removes the ads, but the editors still decide what their paper will publish.",
        "passage": "editorial"
      }
    ],
    "aiCases": [
      {
        "q": "A news app uses AI to remove a fake speech under an editor’s deepfake ban. Is that editorial judgment?",
        "a": "I would argue that the editor made the decisive choice by banning fabricated speeches. If the AI simply identifies clips that break that rule, the editor is still deciding what the app will publish.",
        "passage": "editorial"
      },
      {
        "q": "What if the news app’s AI buries the same fake speech just to maximize watch time?",
        "a": "I would argue that burying the same clip tells us less about editorial judgment here. A system chasing watch time might promote the very same fake speech tomorrow if it drew a bigger audience.",
        "passage": "algorithm"
      }
    ]
  },
  "scj-113": {
    "turns": [
      {
        "q": "Could different contract language change the result in Coinbase?",
        "a": "Gorsuch imagined an agreement expressly giving an arbitrator authority over disputes about future contracts. That could change who decides if later agreements leave the clause intact.",
        "passage": "agreements"
      },
      {
        "q": "Did Gorsuch endorse the lower court’s reasoning in Coinbase?",
        "a": "Gorsuch joined the Court’s decision that a judge had to decide. He emphasized that affirming the result left the Ninth Circuit’s state contract law analysis open to question.",
        "passage": "result"
      }
    ],
    "hypotheticals": [
      {
        "q": "Game terms let an arbitrator decide where disputes go. What if tournament rules name a court?",
        "a": "I would argue that naming a court for lawsuits may leave the arbitrator’s role intact. The decisive wording is whether the parties gave the arbitrator power over later agreements and then changed that promise.",
        "passage": "agreements"
      },
      {
        "q": "What if the tournament rules expressly cancel the earlier arbitration clause?",
        "a": "I would argue that a cancellation both sides accepted should control if it expressly withdraws the arbitrator’s authority. A promise covering future tournaments can itself be amended.",
        "passage": "agreements"
      }
    ],
    "aiCases": [
      {
        "q": "An AI app lets an arbitrator decide what goes to arbitration. A paid upgrade gives that role to a court. Who decides?",
        "a": "I would argue that the upgrade can change who decides if both sides agreed to replace the original clause. I’d check that the new language actually covers the power to decide arbitrability.",
        "passage": "agreements"
      },
      {
        "q": "What if the AI upgrade keeps the original clause letting the arbitrator decide for all future plans?",
        "a": "I would argue that the arbitrator should decide. The original clause expressly covered future plans, and the upgrade kept it in force. A later agreement withdrawing that authority would change my answer.",
        "passage": "agreements"
      }
    ]
  },
  "scj-111": {
    "turns": [
      {
        "q": "Who had to prove an ERISA exemption in Cunningham?",
        "a": "A defendant relying on an ERISA exemption had to raise and prove it. The plan participants could bring a prohibited-transaction claim without first ruling out each exemption.",
        "passage": "defenses"
      },
      {
        "q": "What did the complaint have to allege in Cunningham?",
        "a": "The participants had to allege that a fiduciary caused the plan to enter a transaction and knew or should have known it involved providing goods, services or facilities between the plan and a party in interest, directly or indirectly.",
        "passage": "allegations"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if a pension plan hires an AI adviser and the trustees claim an ERISA exemption?",
        "a": "I would argue that hiring an AI adviser leaves the trustees responsible for proving the exemption they claim. The workers still need to allege the underlying transaction and explain how the vendor qualifies as a party in interest.",
        "passage": "defenses"
      },
      {
        "q": "What if the pension plan’s AI contract is secret when participants sue under ERISA?",
        "a": "I would argue that workers can plead a covered transaction without seeing every contract term. They still need facts connecting the vendor to the plan. The trustees bear the burden on any exemption they invoke.",
        "passage": "allegations"
      }
    ],
    "aiCases": [
      {
        "q": "A pension trustee claims an exemption for an AI vendor’s fees. Must workers disprove it before seeing the invoices?",
        "a": "I would argue that workers needn’t disprove the exemption to get past the pleading stage. They still have to allege a covered transaction. The trustee who relies on the exemption must establish it.",
        "passage": "defenses"
      },
      {
        "q": "What if workers have invoices showing the pension plan’s AI vendor billed twice for one service?",
        "a": "I would argue that the duplicate bills may weaken the trustee’s defense, but they leave the burden of proof in the same place. The trustee must still establish the exemption.",
        "passage": "defenses"
      }
    ]
  },
  "scj-106": {
    "turns": [
      {
        "q": "What did the NLRB have to show in Starbucks?",
        "a": "The NLRB had to show likely success and likely irreparable harm without prompt relief. The balance of hardships and the public interest also had to favor an injunction. The labor charge itself remained open.",
        "passage": "factors"
      },
      {
        "q": "Why wasn’t reasonable cause enough in Starbucks?",
        "a": "The reasonable-cause test gave too much weight to the labor board’s early assessment. A judge had to evaluate the board’s likelihood of success independently before granting temporary relief.",
        "passage": "threshold"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if a Mars labor board seeks an injunction because AI predicts mass firings during a union drive?",
        "a": "I would argue that the AI forecast alone falls short. Even a perfect prediction of firings leaves out what happens to the union drive while the workers are gone. That’s the harm a later order might never undo.",
        "passage": "factors"
      },
      {
        "q": "What if the employer will demolish the union’s only meeting hall before the labor hearing?",
        "a": "I would argue that the board has a stronger case for acting now. Rebuilding the only meeting hall after the hearing won’t restore the meetings workers missed. An available replacement space could weaken that argument.",
        "passage": "factors"
      }
    ],
    "aiCases": [
      {
        "q": "Can a labor board get an injunction if AI warns that union organizers may lose their shifts?",
        "a": "I would argue that the alert alone is too little for an injunction. A forecast can flag a risk, but the board still needs evidence that the cuts are likely and that waiting would cause harm a later order couldn’t repair.",
        "passage": "factors"
      },
      {
        "q": "What if AI already cut every union organizer’s shifts days before the election?",
        "a": "I would argue that the lost organizing time makes a stronger case for immediate relief. Back pay can replace wages. It can’t give organizers back the last days before an election. The other three factors still matter.",
        "passage": "factors"
      }
    ]
  },
  "scj-109": {
    "turns": [
      {
        "q": "Did the bakery drivers win an exemption in Bissonnette?",
        "a": "The bakery drivers won another chance. Their employer’s industry couldn’t disqualify them. Whether they were transportation workers engaged in interstate commerce remained open.",
        "passage": "reserved"
      },
      {
        "q": "What mattered more than the employer’s industry in Bissonnette?",
        "a": "The work mattered. The Court looked at what workers in that class actually do, even if their employer sells baked goods. The drivers still had to establish a sufficient connection to interstate transportation.",
        "passage": "industry"
      }
    ],
    "hypotheticals": [
      {
        "q": "Is a hospital courier who takes blood across state lines exempt from arbitration?",
        "a": "I would argue that the courier has a strong claim if workers in that job regularly carry blood across state lines. A hospital can employ transportation workers just as a bakery can.",
        "passage": "industry"
      },
      {
        "q": "What if a hospital nurse takes a blood sample across state lines just once a year?",
        "a": "I would argue that one trip a year is thin evidence. I’d look at what nurses in that role ordinarily do. A rare delivery during a shift tells us little about the work of the group.",
        "passage": "industry"
      }
    ],
    "aiCases": [
      {
        "q": "Drivers for an AI company haul servers across state lines daily. Could they be exempt from arbitration?",
        "a": "I would argue that the drivers have a strong claim to the exemption. Moving servers across state lines is their daily work. Their employer’s business of selling AI services doesn’t change what the drivers do.",
        "passage": "industry"
      },
      {
        "q": "What if the AI company’s engineers transport servers across state lines once a year and install them the rest of the time?",
        "a": "I would argue that the engineers have a weaker claim. Installing equipment occupies most of their year. One interstate trip says little about whether this class of employees regularly moves goods in interstate commerce.",
        "passage": "industry"
      }
    ]
  },
  "scj-110": {
    "turns": [
      {
        "q": "What could a judge ask for after the answer in Cunningham?",
        "a": "Once a defendant raises an ERISA exemption in its answer, Alito suggested the judge could order the plaintiff to file a reply. That would allow an early look at the defense.",
        "passage": "reply"
      },
      {
        "q": "Did Alito require a reply in every Cunningham case?",
        "a": "The trial judge has a choice. Alito encouraged judges to consider ordering a reply after a defendant raises an exemption. His concurrence left the original pleading burden unchanged.",
        "passage": "reply"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if a pension plan hires an AI adviser and the trustees claim an ERISA exemption?",
        "a": "I would argue that the judge should consider asking workers for a short reply once the trustees raise the exemption. A focused response could reveal exactly which fees are disputed before the parties spend money on discovery.",
        "passage": "reply"
      },
      {
        "q": "What if the pension plan’s AI contract is secret when participants sue under ERISA?",
        "a": "I would argue that ordering an immediate reply may accomplish little if only the trustees can see the contract. The judge has discretion to wait until the workers can identify the charges they dispute.",
        "passage": "reply"
      }
    ],
    "aiCases": [
      {
        "q": "A pension trustee claims an exemption for an AI vendor’s fees. Must workers disprove it before seeing the invoices?",
        "a": "I would argue that the judge should wait before ordering a detailed reply on fees if the workers lack the invoices. A reply is useful only if workers have enough information to explain what they dispute.",
        "passage": "reply"
      },
      {
        "q": "What if workers have invoices showing the pension plan’s AI vendor billed twice for one service?",
        "a": "I would argue that this is a good time to order a focused reply once the trustee raises the exemption. Workers can identify the two charges and explain why they appear to cover a single service.",
        "passage": "reply"
      }
    ]
  },
  "scj-112": {
    "turns": [
      {
        "q": "In Muldrow, could a transfer cause harm with no pay cut?",
        "a": "Yes. A discriminatory transfer must leave the employee worse off in some term or condition of work. Even a modest disadvantage can count while pay stays the same.",
        "passage": "harm"
      },
      {
        "q": "What changed in Muldrow’s day-to-day work?",
        "a": "Muldrow described more weekend shifts, lower-profile assignments and the loss of her take-home car. The lower courts still had to address proof and which arguments she had preserved.",
        "passage": "schedule"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if a sex-based transfer blocks access to flight training but leaves pay unchanged?",
        "a": "I would argue that losing access to flight training can leave the worker worse off even at the same salary. I’d want to know whether the worker actually qualified for the course before the transfer.",
        "passage": "harm"
      },
      {
        "q": "What if the sex-based transfer preserves flight training but moves the worker to nights?",
        "a": "I would argue that a forced move to nights can be a real disadvantage. Losing reliable childcare would make that concrete. If the worker preferred nights, the argument would be weaker.",
        "passage": "schedule"
      }
    ],
    "aiCases": [
      {
        "q": "An employer uses AI to transfer women out of jobs eligible for promotion. Does unchanged pay matter?",
        "a": "I would argue that losing a real chance at promotion can make a job worse even if today’s paycheck stays the same. The strongest evidence would be a promotion the employee could pursue before the transfer but can no longer seek.",
        "passage": "harm"
      },
      {
        "q": "What if the same sex-based AI transfer leaves pay, duties and promotion prospects equal?",
        "a": "I would argue that the record still needs some disadvantage. If the two jobs really offer equal prospects, I’d look for a change in hours, responsibilities or benefits that left the employee worse off.",
        "passage": "harm"
      }
    ]
  },
  "scj-114": {
    "turns": [
      {
        "q": "In Muldrow, could a transfer cause harm with no pay cut?",
        "a": "Yes. Kavanaugh agreed with the result and went further. He considered a discriminatory transfer itself enough. The Court required some disadvantage to a term or condition of work.",
        "passage": "harm"
      },
      {
        "q": "Why could pay still matter in Muldrow?",
        "a": "In Kavanaugh’s view, a discriminatory transfer itself established the violation. Whether compensation changed could still affect how much the employee recovered.",
        "passage": "damages"
      }
    ],
    "hypotheticals": [
      {
        "q": "What if a sex-based transfer blocks access to flight training but leaves pay unchanged?",
        "a": "I would argue that the employer injured the worker by using sex to decide the transfer. Under the concurrence’s approach, the lost training could affect damages even though the transfer itself supplies the harm.",
        "passage": "harm"
      },
      {
        "q": "What if the sex-based transfer preserves flight training but moves the worker to nights?",
        "a": "I would argue that the discriminatory transfer itself is the injury, even if the worker prefers nights. That’s where the separate opinion goes further than the Court’s requirement of some job disadvantage.",
        "passage": "harm"
      }
    ],
    "aiCases": [
      {
        "q": "An employer uses AI to transfer women out of jobs eligible for promotion. Does unchanged pay matter?",
        "a": "I would argue that using sex to decide who gets transferred is itself the injury. The lost chance at promotion could affect damages. On the concurrence’s reasoning, the worker needn’t prove that extra loss.",
        "passage": "harm"
      },
      {
        "q": "What if the same sex-based AI transfer leaves pay, duties and promotion prospects equal?",
        "a": "I would argue that even two equally desirable jobs can be assigned discriminatorily. The employer used sex to transfer the employee. On this separate view, that is enough, even if pay and prospects stayed exactly the same.",
        "passage": "harm"
      }
    ]
  },
  "scj-116": {
    "turns": [
      {
        "q": "Who decided which contract controlled in Coinbase?",
        "a": "A judge had to resolve the conflict first. The user agreement and sweepstakes rules pointed in different directions about who could decide whether the dispute belonged in arbitration.",
        "passage": "judge"
      },
      {
        "q": "Did the Supreme Court pick the winning contract in Coinbase?",
        "a": "The Court settled who could decide the conflict. It left open whether the sweepstakes rules had replaced the earlier agreement’s delegation clause under state law.",
        "passage": "reserved"
      }
    ],
    "hypotheticals": [
      {
        "q": "Game terms let an arbitrator decide where disputes go. What if tournament rules name a court?",
        "a": "I would argue that a judge should first decide which agreement controls. Sending the case straight to arbitration would assume the game terms already won. The key is whether the tournament rules cover that same decision.",
        "passage": "judge"
      },
      {
        "q": "What if the tournament rules expressly cancel the earlier arbitration clause?",
        "a": "I would argue that an agreed cancellation could remove the conflict. I’d first check whether both sides accepted the new rules and whether they also canceled the arbitrator’s power to decide where the dispute belongs.",
        "passage": "reserved"
      }
    ],
    "aiCases": [
      {
        "q": "An AI app lets an arbitrator decide what goes to arbitration. A paid upgrade gives that role to a court. Who decides?",
        "a": "I would argue that a judge must settle which agreement controls first. Handing the conflict to the arbitrator would assume that the original terms survived the upgrade. That is exactly what the parties dispute.",
        "passage": "judge"
      },
      {
        "q": "What if the AI upgrade keeps the original clause letting the arbitrator decide for all future plans?",
        "a": "I would argue that the reason for a judge to choose between agreements disappears if both sides accepted the upgrade. Both versions now give the same decision to the arbitrator.",
        "passage": "judge"
      }
    ]
  }
};

export function preparedAnswer(id, question) {
  const sets = JUSTICE_QUESTIONS[id];
  if (!sets) return null;
  for (const [group, turns] of Object.entries(sets)) {
    const turn = turns.find(item => item.q === question.trim());
    if (turn) return { mode: group === 'turns' ? 'record' : 'analogy', passageId: turn.passage, text: turn.a };
  }
  return null;
}
