// Generated from content/questions/us by scripts/build-us-questions.mjs.
export const US_PACKS = [
  {
    "id": "nv",
    "label": "Nevada",
    "sourceType": "nevada-style",
    "review": "pending",
    "note": "Handle a Reno default, a paid radio spot and a fee split under Nevada’s local rules."
  },
  {
    "id": "tx",
    "label": "Texas",
    "sourceType": "texas-style",
    "review": "pending",
    "note": "Advise a Houston trial team on fee arrangements, client property, referrals and professional independence."
  },
  {
    "id": "il",
    "label": "Illinois",
    "sourceType": "illinois-style",
    "review": "pending",
    "note": "Handle Chicago retainers, account reconciliations, reporting duties and a disputed fee release."
  },
  {
    "id": "mn",
    "label": "Minnesota",
    "sourceType": "minnesota-style",
    "review": "pending",
    "note": "Manage a Twin Cities client file from intake through trust distributions, trial and handoff."
  },
  {
    "id": "oh",
    "label": "Ohio",
    "sourceType": "ohio-style",
    "review": "pending",
    "note": "Practice Ohio insurance notices, fee disputes, trust accounting and targeted client communications."
  },
  {
    "id": "wa",
    "label": "Washington",
    "sourceType": "washington-style",
    "review": "pending",
    "note": "Work through coverage notices, flat fees, trust records and supervision in a Puget Sound practice."
  }
];
export const STUDY_PACKS = [
  {
    "id": "id",
    "label": "Idaho",
    "sourceType": "idaho-style",
    "review": "pending",
    "note": "The Boise office is moving. Sort a client archive, supervise the handoff and decide what to send. Ungraded practice with independent review pending.",
    "studyOnly": true,
    "count": 15
  },
  {
    "id": "ne",
    "label": "Nebraska",
    "sourceType": "nebraska-style",
    "review": "pending",
    "note": "Work with self-represented litigants, a cooperative and a part-time county attorney. Ungraded practice with independent review pending.",
    "studyOnly": true,
    "count": 15
  },
  {
    "id": "me",
    "label": "Maine",
    "sourceType": "maine-style",
    "review": "pending",
    "note": "A coastal practice is changing hands. Check the notices, the buyer’s requests and the files staying behind. Ungraded practice with independent review pending.",
    "studyOnly": true,
    "count": 15
  },
  {
    "id": "hi",
    "label": "Hawaiʻi",
    "sourceType": "hawaii-style",
    "review": "pending",
    "note": "Staff a nonprofit advice clinic, then follow a visitor into a continuing engagement. Ungraded practice with independent review pending.",
    "studyOnly": true,
    "count": 15
  }
];
export const US_SCENARIOS = [
  {
    "id": "nv_settlement",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A number we can live with",
    "from": "Maya Chen",
    "role": "Litigation partner",
    "body": "The Reno buyer offered $38,000. Our client gave us no settlement authority. Can I accept before the offer expires tonight?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reach the client now and let the client decide."
      },
      {
        "grade": "wrong",
        "text": "Accept subject to our internal review.",
        "why": "The firm cannot give itself settlement authority."
      },
      {
        "grade": "wrong",
        "text": "Have the mediator accept on the client’s behalf.",
        "why": "A mediator has no authority from this client either."
      }
    ],
    "explanation": "The lawyer can recommend a dollar figure. The decision to settle belongs to the client even on a short deadline.",
    "rule": "NRPC 1.2(a) — Scope of Representation and Allocation of Authority Between Client and Lawyer",
    "ruleNumber": "1.2",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_2",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_advance",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Upcoming expert costs",
    "from": "Eli Lake",
    "role": "Accounts clerk",
    "body": "The client advanced $3,200 for an appraisal. The appraiser has done no work and incurred no expense. Where does the check go?",
    "choices": [
      {
        "grade": "correct",
        "text": "Deposit in trust until the expense is incurred."
      },
      {
        "grade": "wrong",
        "text": "Pay operating because we signed the engagement.",
        "why": "Signing alone does not incur the appraisal cost."
      },
      {
        "grade": "wrong",
        "text": "Keep half in operating as an estimate.",
        "why": "A forecast cannot justify a partial withdrawal."
      }
    ],
    "explanation": "Nevada treats advances for expenses as trust funds until costs are incurred. Record the deposit for this client.",
    "rule": "NRPC 1.15(c) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_15",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_inbox",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Your payroll file came to me",
    "from": "Jo Diaz",
    "role": "Associate",
    "body": "An opponent emailed a case spreadsheet. The cover message names a different recipient and I know the attachment came by mistake. What does the rule require first?",
    "choices": [
      {
        "grade": "correct",
        "text": "Notify the sender promptly."
      },
      {
        "grade": "wrong",
        "text": "Wait for a privilege designation.",
        "why": "Mistaken delivery triggers notice even without a privilege stamp."
      },
      {
        "grade": "wrong",
        "text": "Tell our client and let them decide about notice.",
        "why": "The duty runs to the sender."
      }
    ],
    "explanation": "Prompt notice gives the sender a chance to act. Any separate duty about use or return requires further analysis.",
    "rule": "NRPC 4.4(b) — Respect for Rights of Third Persons",
    "ruleNumber": "4.4",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule4_4",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_biography",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Credentials before we hire you",
    "from": "Lila Song",
    "role": "Intake coordinator",
    "body": "A prospective client specifically asks for our Nevada Lawyer’s Biographical Data Form. Will an informal call about the team suffice?",
    "choices": [
      {
        "grade": "correct",
        "text": "Supply the written form with the required information."
      },
      {
        "grade": "wrong",
        "text": "Wait for a signed retainer.",
        "why": "A prospective client can request the form."
      },
      {
        "grade": "wrong",
        "text": "Read a few highlights over the phone.",
        "why": "Oral highlights omit the prescribed written format."
      }
    ],
    "explanation": "Nevada requires written biographical information to be available on request. Check the required fields before sending it.",
    "rule": "NRPC 1.4(c) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_4",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_hours",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Free legal clinic calendar",
    "from": "June Patel",
    "role": "Pro bono coordinator",
    "body": "I’m setting the annual volunteer target for Nevada attorneys. How does the state rule describe the time goal?",
    "choices": [
      {
        "grade": "correct",
        "text": "An aspiration of at least 20 hours per year."
      },
      {
        "grade": "wrong",
        "text": "A compulsory 50 hours for every lawyer.",
        "why": "The number and mandatory framing both miss Nevada’s text."
      },
      {
        "grade": "wrong",
        "text": "Twenty hours for the firm collectively.",
        "why": "The aspiration applies to each lawyer."
      }
    ],
    "explanation": "Nevada expresses an individual annual goal. Separate reporting obligations should be checked independently.",
    "rule": "NRPC 6.1(a) — Pro Bono Publico Service",
    "ruleNumber": "6.1",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule6_1",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_default",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The answer is late",
    "from": "Jo Diaz",
    "role": "Associate",
    "body": "Defense counsel missed the answer deadline. I know who represents the defendant. What courtesy does Nevada’s default rule call for before seeking entry?",
    "choices": [
      {
        "grade": "correct",
        "text": "Ask opposing counsel whether they intend to proceed."
      },
      {
        "grade": "wrong",
        "text": "Contact only the court clerk about the deadline.",
        "why": "The clerk cannot speak to opposing counsel’s intentions."
      },
      {
        "grade": "wrong",
        "text": "Enter default and ask counsel afterward.",
        "why": "The rule calls for inquiry before entry."
      }
    ],
    "explanation": "Rule 3.5A says counsel should first inquire about the opposing lawyer’s intentions. That guidance does not itself extend a procedural deadline.",
    "rule": "NRPC 3.5A — Relations With Opposing Counsel",
    "ruleNumber": "3.5A",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule3_5A",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_radio",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "First drive-time broadcast",
    "from": "Omar Hill",
    "role": "Marketing lead",
    "body": "A station aired our paid legal-services ad this morning. It had no advance review. What filing should I calendar under Nevada’s advertising rule?",
    "choices": [
      {
        "grade": "correct",
        "text": "Submit the recording, form and fee within 15 days of first dissemination."
      },
      {
        "grade": "wrong",
        "text": "File only if a listener complains.",
        "why": "The paid broadcast itself triggers filing."
      },
      {
        "grade": "wrong",
        "text": "File within 30 days of the final broadcast.",
        "why": "The clock starts with first dissemination."
      }
    ],
    "explanation": "The State Bar filing runs from the first airing. Use the prescribed format and include the required form and fee.",
    "rule": "NRPC 7.2A(a) — Advertising Filing Requirements",
    "ruleNumber": "7.2A",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule7_2A",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_split",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Two firms, one invoice",
    "from": "Maya Chen",
    "role": "Litigation partner",
    "body": "An outside lawyer referred a matter and will receive 15%. The total fee is reasonable and the client knows two firms are involved but has never seen the split. What is missing?",
    "choices": [
      {
        "grade": "correct",
        "text": "Client agreement to the arrangement and shares, confirmed in writing."
      },
      {
        "grade": "wrong",
        "text": "An internal signed division agreement alone.",
        "why": "The client must agree too."
      },
      {
        "grade": "wrong",
        "text": "Client approval of the total alone.",
        "why": "The agreement must include each lawyer’s portion."
      }
    ],
    "explanation": "Under this Nevada provision the client needs to agree to the actual division. Confirm that agreement in writing.",
    "rule": "NRPC 1.5(e) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_5",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_bank",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A cushion for wire fees",
    "from": "Eli Lake",
    "role": "Accounts clerk",
    "body": "Our trust bank requires $18 to cover a service charge. May I put $500 of firm funds there as a general cushion?",
    "choices": [
      {
        "grade": "correct",
        "text": "Limit our deposit to the $18 necessary for the charge."
      },
      {
        "grade": "wrong",
        "text": "Deposit $500 if we ledger it separately.",
        "why": "A separate entry cannot expand the amount allowed."
      },
      {
        "grade": "wrong",
        "text": "Never deposit even the necessary $18.",
        "why": "Nevada makes a narrow bank-charge exception."
      }
    ],
    "explanation": "Firm money can cover necessary bank service charges on the account. A general reserve exceeds that permission.",
    "rule": "NRPC 1.15(b) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_15",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_intake",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The consultation we declined",
    "from": "Lila Song",
    "role": "Intake coordinator",
    "body": "A genuine prospective client told us private bargaining limits during a consultation. We declined the case. A reporter wants those figures. No consent or exception applies.",
    "choices": [
      {
        "grade": "correct",
        "text": "Keep the figures confidential."
      },
      {
        "grade": "wrong",
        "text": "Give the figures after sending a declination.",
        "why": "Declining the engagement does not free the information."
      },
      {
        "grade": "wrong",
        "text": "Share them because the meeting was free.",
        "why": "Payment does not determine prospective-client protection."
      }
    ],
    "explanation": "Nevada restricts use and disclosure of consultation information even when representation never starts. The former-client exceptions do not apply here.",
    "rule": "NRPC 1.18(b) — Duties to Prospective Client",
    "ruleNumber": "1.18",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_18",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_precedent",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The case under the old caption",
    "from": "Jo Diaz",
    "role": "Associate",
    "body": "I found controlling Nevada authority directly against our position under a former party name. The opponent missed it. Can we distinguish it without naming it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Identify the authority to the court and argue the distinction."
      },
      {
        "grade": "wrong",
        "text": "Leave it for opposing counsel to find.",
        "why": "Counsel’s omission is precisely why disclosure matters."
      },
      {
        "grade": "wrong",
        "text": "Cite only a favorable lower court ruling.",
        "why": "That would still omit the controlling adverse decision."
      }
    ],
    "explanation": "A known directly adverse authority in the controlling jurisdiction must be disclosed when the other side has not presented it.",
    "rule": "NRPC 3.3(a)(2) — Candor Toward the Tribunal",
    "ruleNumber": "3.3",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule3_3",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_dispute",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "One line on the closing statement",
    "from": "Eli Lake",
    "role": "Accounts clerk",
    "body": "We hold $46,000 in cleared funds. Two parties genuinely dispute $4,000. Our client is entitled to the remaining $42,000 today. What gets released?",
    "choices": [
      {
        "grade": "correct",
        "text": "Deliver $42,000 promptly and hold $4,000 separately."
      },
      {
        "grade": "wrong",
        "text": "Hold all $46,000 until both sign a release.",
        "why": "The undisputed portion is due now."
      },
      {
        "grade": "wrong",
        "text": "Give everything to the client against a promise to repay.",
        "why": "The disputed funds must stay separate."
      }
    ],
    "explanation": "Separate the contested amount until the dispute is resolved and promptly distribute what is undisputed.",
    "rule": "NRPC 1.15(e) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_15",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_crossclaim",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Both clients signed",
    "from": "Maya Chen",
    "role": "Litigation partner",
    "body": "Two clients signed detailed conflict consents. One now wants us to assert a crossclaim against the other while we still represent both in this same case. Does consent cure this?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline that dual role and address separate representation."
      },
      {
        "grade": "wrong",
        "text": "Proceed because each signed after consulting counsel.",
        "why": "Even fully informed signatures cannot satisfy the same-case condition."
      },
      {
        "grade": "wrong",
        "text": "Put different initials on the two briefs I supervise.",
        "why": "The proposal still has you representing both sides."
      }
    ],
    "explanation": "Nevada’s consent route excludes a claim against another client the lawyer represents in the same litigation. Review withdrawal obligations separately.",
    "rule": "NRPC 1.7(b)(3) — Conflict of Interest: Current Clients",
    "ruleNumber": "1.7",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_7",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_bundle",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "One release for three shops",
    "from": "Jo Diaz",
    "role": "Associate",
    "body": "Three shop owners we represent want one aggregate settlement. They approved the total orally. One refuses to disclose its share to the others. May we participate as proposed?",
    "choices": [
      {
        "grade": "correct",
        "text": "Disclose each share and get every client’s informed consent in a signed writing before proceeding."
      },
      {
        "grade": "wrong",
        "text": "Use a two-thirds vote after disclosing the total.",
        "why": "Each client must consent."
      },
      {
        "grade": "wrong",
        "text": "Get signatures on separate undisclosed allocations.",
        "why": "Each client needs to know every participant’s part."
      }
    ],
    "explanation": "The disclosure covers the claims and each participant’s share. Individual informed consent in signed writings is required before proceeding.",
    "rule": "NRPC 1.8(g) — Conflict of Interest: Current Clients: Specific Rules",
    "ruleNumber": "1.8",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_8",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "nv_safety",
    "jurisdiction": "Nevada",
    "sourceType": "nevada-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A deliberate refrigeration shutdown",
    "from": "Maya Chen",
    "role": "Litigation partner",
    "body": "I believe a client is about to commit a criminal act by deliberately disabling hospital cooling. I believe it will likely cause reasonably certain death. Limited disclosure is reasonably necessary to prevent it. What does Nevada require?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reveal the information reasonably necessary to prevent the criminal act."
      },
      {
        "grade": "wrong",
        "text": "Treat every safety disclosure as optional.",
        "why": "Paragraph (d) makes disclosure mandatory on these facts."
      },
      {
        "grade": "wrong",
        "text": "Release our entire representation file.",
        "why": "Necessity limits what may be revealed."
      }
    ],
    "explanation": "The criminal act and danger meet Nevada’s mandatory threshold. Limit the disclosure to what you reasonably believe necessary for prevention.",
    "rule": "NRPC 1.6(d) — Confidentiality of Information",
    "ruleNumber": "1.6",
    "shelfId": "nevada",
    "sourceUrl": "https://www.leg.state.nv.us/courtrules/rpc.html#RPCRule1_6",
    "officialSourceLabel": "Nevada Legislature",
    "localSourceFile": "content/questions/us/nv.md",
    "sourceLabel": "Nevada questions and answer key",
    "sourceNote": "Amendments through October 31, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_plea",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Offer expires at four",
    "from": "Nina Bell",
    "role": "Defense associate",
    "body": "I explained the plea terms, risks and alternatives. Our competent adult client wants to reject the deal. I think the offer is excellent. Who decides?",
    "choices": [
      {
        "grade": "correct",
        "text": "The client chooses the plea after consultation."
      },
      {
        "grade": "wrong",
        "text": "Counsel decides because the choice affects trial strategy.",
        "why": "Plea decisions belong to the client."
      },
      {
        "grade": "wrong",
        "text": "The parent who pays our bills has the final say.",
        "why": "Paying for counsel gives no such authority."
      }
    ],
    "explanation": "Texas specifically reserves the plea decision to the client after consultation. Document the advice and the client’s instructions.",
    "rule": "TDRPC 1.02(a)(3) — Scope and Objectives of Representation",
    "ruleNumber": "1.02",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_acquittal",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Bonus for a clean verdict",
    "from": "Ben Moss",
    "role": "Billing partner",
    "body": "A prospective criminal defendant suggests a base fee plus $6,000 only if acquitted. Can I include the bonus?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the outcome-based bonus."
      },
      {
        "grade": "wrong",
        "text": "Use the bonus if the base rate is reasonable.",
        "why": "A fixed base does not cure a contingent component."
      },
      {
        "grade": "wrong",
        "text": "Charge the bonus only after a jury verdict.",
        "why": "Acquittal is exactly the contingency."
      }
    ],
    "explanation": "Texas prohibits contingent fees for representing criminal defendants. A partial contingency still depends on the outcome.",
    "rule": "TDRPC 1.04(e) — Fees (Effective March 1, 2005)",
    "ruleNumber": "1.04",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_status",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Did the court set a date?",
    "from": "Mina Scott",
    "role": "Client",
    "body": "I asked twice this week whether my hearing has been scheduled. I need to arrange coverage at the shop. The docket still says pending. What should my lawyer do?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reply promptly with the current status."
      },
      {
        "grade": "wrong",
        "text": "Wait until there is a definite hearing date.",
        "why": "A pending setting is useful information too."
      },
      {
        "grade": "wrong",
        "text": "Wait for the monthly invoice to include a note.",
        "why": "A billing cycle cannot justify delaying this reasonable request."
      }
    ],
    "explanation": "Reasonable requests for information call for a prompt response even if the answer is that nothing has changed.",
    "rule": "TDRPC 1.03(a) — Communication",
    "ruleNumber": "1.03",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_coin",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A rare coin in the mail",
    "from": "Ari Ford",
    "role": "Case assistant",
    "body": "Our client sent an original collectible coin for inspection. Do the property rules cover the coin as well as funds?",
    "choices": [
      {
        "grade": "correct",
        "text": "Identify it as client property and secure it separately."
      },
      {
        "grade": "wrong",
        "text": "Place it in our unmarked office display case.",
        "why": "A shared display does not identify and safeguard it."
      },
      {
        "grade": "wrong",
        "text": "Record only an estimated dollar value.",
        "why": "Recording a valuation leaves the actual property unprotected."
      }
    ],
    "explanation": "Texas extends safekeeping duties to physical property. Identify ownership and arrange appropriate protection.",
    "rule": "TDRPC 1.15(a) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_witness",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "The eyewitness wants a bonus",
    "from": "Nina Bell",
    "role": "Trial associate",
    "body": "A witness wants $1,000 only if the jury finds for our client. The amount is smaller than our expert’s bill. Is this arrangement acceptable?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline the verdict-based payment."
      },
      {
        "grade": "wrong",
        "text": "Agree if we disclose the bonus on cross-examination.",
        "why": "Disclosure does not validate outcome-based compensation."
      },
      {
        "grade": "wrong",
        "text": "Pay through our investigator.",
        "why": "Indirect payment leaves the condition intact."
      }
    ],
    "explanation": "The prohibited incentive is tying payment to testimony or the outcome. Proper expenses and reasonable compensation permitted by the rule require a different analysis.",
    "rule": "TDRPC 3.04(b) — Fairness in Adjudicatory Proceedings",
    "ruleNumber": "3.04",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_contract",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Three percentages on a handshake",
    "from": "Ben Moss",
    "role": "Billing partner",
    "body": "The client understands our different percentages for settlement, trial and appeal in a civil recovery. Is a handshake enough to memorialize the contingency?",
    "choices": [
      {
        "grade": "correct",
        "text": "Put the calculation, percentages and treatment of expenses in writing."
      },
      {
        "grade": "wrong",
        "text": "Put only the largest percentage on the invoice.",
        "why": "The method and different stages matter at the agreement stage."
      },
      {
        "grade": "wrong",
        "text": "Wait until closing to document what we meant.",
        "why": "A closing statement cannot replace a written contingent fee agreement."
      }
    ],
    "explanation": "A written agreement should identify how the fee is earned and calculated, including how expenses affect the calculation.",
    "rule": "TDRPC 1.04(d) — Fees (Effective March 1, 2005)",
    "ruleNumber": "1.04",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_recording",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A warehouse worker told us",
    "from": "Ari Ford",
    "role": "Case assistant",
    "body": "An independent witness gave us nonpublic facts about our client during the engagement. They are outside evidentiary privilege. Are they outside Texas confidentiality solely for that reason?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. The rule also protects unprivileged client information."
      },
      {
        "grade": "wrong",
        "text": "Yes. Only statements made directly to counsel count.",
        "why": "The source can be someone outside the attorney-client relationship."
      },
      {
        "grade": "wrong",
        "text": "Yes. Only evidence excluded at trial is protected.",
        "why": "Evidentiary admissibility does not resolve confidentiality."
      }
    ],
    "explanation": "Information acquired from other sources in the course of representation can fall within the Texas definition. Consider exceptions separately before disclosing anything.",
    "rule": "TDRPC 1.05(a) — Confidentiality of Information",
    "ruleNumber": "1.05",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_rent",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Landlord and tenant on one docket",
    "from": "Nina Bell",
    "role": "Trial associate",
    "body": "The opposing parties in a pending rent suit want one lawyer for both sides through trial. They offer signed waivers and a single fee. May I represent both?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline the dual representation."
      },
      {
        "grade": "wrong",
        "text": "Accept after explaining the risks in writing.",
        "why": "Paragraph (a) has no consent exception."
      },
      {
        "grade": "wrong",
        "text": "Accept as long as the parties split the fee equally.",
        "why": "The problem is their opposing positions."
      }
    ],
    "explanation": "The Texas rule directly bars one lawyer from representing opposing parties in the same litigation.",
    "rule": "TDRPC 1.06(a) — Conflict of Interest: General Rule",
    "ruleNumber": "1.06",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_investigator",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A friendly call from our investigator",
    "from": "Rosa Vela",
    "role": "Investigator",
    "body": "We know the individual plaintiff has counsel on this claim. No law authorizes contact and counsel has not consented. Can you send me to discuss the claim privately?",
    "choices": [
      {
        "grade": "correct",
        "text": "Route the request through the plaintiff’s lawyer."
      },
      {
        "grade": "wrong",
        "text": "Proceed because you are a nonlawyer.",
        "why": "Counsel cannot cause another person to make the prohibited contact."
      },
      {
        "grade": "wrong",
        "text": "Proceed if you ask only about damages.",
        "why": "Damages are part of the represented matter."
      }
    ],
    "explanation": "The communication restriction reaches contacts the lawyer causes or encourages. Using an intermediary changes nothing here.",
    "rule": "TDRPC 4.02(a) — Communication with One Represented by Counsel",
    "ruleNumber": "4.02",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_pressure",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A demand with two deadlines",
    "from": "Leo Dean",
    "role": "Commercial partner",
    "body": "I propose threatening a disciplinary complaint against opposing counsel solely to improve the settlement number in a civil case. Does it matter that the complaint has a plausible basis?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the threat and evaluate reporting obligations separately."
      },
      {
        "grade": "wrong",
        "text": "Send it if the allegations are supportable.",
        "why": "The sole purpose of this threat is civil leverage."
      },
      {
        "grade": "wrong",
        "text": "Threaten privately instead of in the demand letter.",
        "why": "An oral threat presents the same problem."
      }
    ],
    "explanation": "Texas expressly addresses disciplinary or criminal charges threatened solely for a civil advantage. Consider any genuine reporting duty independently.",
    "rule": "TDRPC 4.04(b)(1) — Respect for Rights of Third Persons",
    "ruleNumber": "4.04",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_departure",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Closing an hourly file",
    "from": "Ben Moss",
    "role": "Billing partner",
    "body": "Our representation has ended. The client paid an hourly advance. We earned $1,100 of $2,000 and there are no costs or disputes. What should we do about the balance?",
    "choices": [
      {
        "grade": "correct",
        "text": "Return $900 and protect the transition to new counsel."
      },
      {
        "grade": "wrong",
        "text": "Keep the advance for possible questions next year.",
        "why": "Speculative work has not earned the balance."
      },
      {
        "grade": "wrong",
        "text": "Require a release before returning the money.",
        "why": "Refund of unearned fees is a termination duty."
      }
    ],
    "explanation": "The client is entitled to the unearned part. Also allow time to obtain counsel and surrender property due to the client.",
    "rule": "TDRPC 1.16(d) — Declining or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_transfer",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Settlement terms for future suits",
    "from": "Leo Dean",
    "role": "Commercial partner",
    "body": "A defendant will settle this ordinary civil case if I agree never to represent any other claimant against it. My current client likes the price. Can I agree?",
    "choices": [
      {
        "grade": "correct",
        "text": "Negotiate away that restriction on my practice."
      },
      {
        "grade": "wrong",
        "text": "Accept if the client directs me to.",
        "why": "Client approval cannot remove a professional restriction."
      },
      {
        "grade": "wrong",
        "text": "Sign the restriction in a confidential side letter.",
        "why": "The side letter remains part of the settlement."
      }
    ],
    "explanation": "The restriction limits future practice as part of a civil settlement. The rule’s disciplinary-settlement exception has no application here.",
    "rule": "TDRPC 5.06(b) — Restrictions on Right to Practice",
    "ruleNumber": "5.06",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_referral",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Bringing in appellate counsel",
    "from": "Ben Moss",
    "role": "Billing partner",
    "body": "Two firms will assume joint responsibility for an appeal and the total fee is proper. Before we associate, the client has orally approved every term. What is still needed for the split?",
    "choices": [
      {
        "grade": "correct",
        "text": "Obtain the client’s written consent to the required terms before association."
      },
      {
        "grade": "wrong",
        "text": "Confirm orally now and get consent when the appeal ends.",
        "why": "Consent in writing must precede the association."
      },
      {
        "grade": "wrong",
        "text": "Have both firms sign and send the client a copy.",
        "why": "The firms cannot substitute their signatures for the client’s consent."
      }
    ],
    "explanation": "Document the participants, the basis of division and the shares or their agreed basis. Joint responsibility alone does not satisfy the timing and writing requirements.",
    "rule": "TDRPC 1.04(f)(2) — Fees (Effective March 1, 2005)",
    "ruleNumber": "1.04",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_equity",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "My client’s second bakery",
    "from": "Leo Dean",
    "role": "Commercial partner",
    "body": "I plan to buy a stake in a client’s business. Terms are fair and fully disclosed in understandable writing. The client has no independent lawyer. I gave oral advice to seek one. Can we sign today without more?",
    "choices": [
      {
        "grade": "correct",
        "text": "Advise in writing, allow a reasonable opportunity, then obtain written informed consent covering terms and my role."
      },
      {
        "grade": "wrong",
        "text": "Close if the client initials the price.",
        "why": "The price alone leaves out the role and independent-advice safeguards."
      },
      {
        "grade": "wrong",
        "text": "Send the advice letter after closing.",
        "why": "A post-closing letter gives no meaningful opportunity before the transaction."
      }
    ],
    "explanation": "The unrepresented client needs written advice about independent counsel and time to seek it. Written informed consent must address both the deal and the lawyer’s role.",
    "rule": "TDRPC 1.08(a) — Conflict of Interest: Prohibited Transactions",
    "ruleNumber": "1.08",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "tx_inspection",
    "jurisdiction": "Texas",
    "sourceType": "texas-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Falsified lift inspections",
    "from": "Nina Bell",
    "role": "Associate",
    "body": "Confidential records clearly establish that a client is likely to commit a fraudulent act by certifying unsafe lifts tomorrow. Serious bodily harm is likely, and a limited warning reasonably appears necessary to prevent the act. What now?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reveal confidential information to the extent reasonably necessary for prevention."
      },
      {
        "grade": "wrong",
        "text": "Keep silent unless the client agrees to disclosure.",
        "why": "Paragraph (e) imposes an affirmative duty at this threshold."
      },
      {
        "grade": "wrong",
        "text": "Wait until an injury confirms the prediction.",
        "why": "Waiting would defeat prevention."
      }
    ],
    "explanation": "Texas makes disclosure mandatory on these facts. The clear evidence, likelihood of the act and danger, and need for prevention define the duty and its limits.",
    "rule": "TDRPC 1.05(e) — Confidentiality of Information",
    "ruleNumber": "1.05",
    "shelfId": "texas",
    "sourceUrl": "https://www.txcourts.gov/media/1459244/texas-disciplinary-rules-of-professional-conduct-pdf.pdf",
    "officialSourceLabel": "Supreme Court of Texas",
    "localSourceFile": "content/questions/us/tx.md",
    "sourceLabel": "Texas questions and answer key",
    "sourceNote": "Effective March 7, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_label",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "No refunds, even on day one",
    "from": "Cam Frost",
    "role": "Intake partner",
    "body": "Can I label our new client’s fee nonrefundable if we print that term in bold and have her initial it separately?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the nonrefundable term."
      },
      {
        "grade": "wrong",
        "text": "Keep it with separate initials.",
        "why": "Initials cannot validate a prohibited term."
      },
      {
        "grade": "wrong",
        "text": "Call it a nonrefundable retainer instead.",
        "why": "The rule covers retainers too."
      }
    ],
    "explanation": "Illinois prohibits both nonrefundable fees and nonrefundable retainers. Explain the actual fee arrangement and refund rights.",
    "rule": "Ill. R. Prof’l Conduct 1.5(c) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_limited",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Review just the lease",
    "from": "Eve Marsh",
    "role": "Associate",
    "body": "A tenant wants only a lease review. The limitation is reasonable here and she understands the risks and alternatives. Can we take that limited role under this paragraph?",
    "choices": [
      {
        "grade": "correct",
        "text": "Yes, with the tenant’s informed consent."
      },
      {
        "grade": "wrong",
        "text": "No, we must attend all negotiations too.",
        "why": "The rule permits reasonable limits."
      },
      {
        "grade": "wrong",
        "text": "Yes, even if the tenant objects to the limitation.",
        "why": "Reasonableness alone cannot supply consent."
      }
    ],
    "explanation": "Illinois allows a reasonable limitation with informed consent. Document precisely which work the client will handle.",
    "rule": "Ill. R. Prof’l Conduct 1.2(c) — Scope Of Representation And Allocation Of Authority Between Client And Lawyer",
    "ruleNumber": "1.2",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_minimum",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Maintaining the bank minimum",
    "from": "Tom Rose",
    "role": "Trust clerk",
    "body": "Our bank requires an extra $25 to meet the minimum balance of a client trust account. May the firm supply that amount?",
    "choices": [
      {
        "grade": "correct",
        "text": "Deposit only the necessary $25."
      },
      {
        "grade": "wrong",
        "text": "Add a general emergency reserve too.",
        "why": "That would exceed the narrow exception."
      },
      {
        "grade": "wrong",
        "text": "Ask another client to lend the account $25.",
        "why": "Another client’s property cannot serve this purpose."
      }
    ],
    "explanation": "Illinois permits the lawyer’s funds only to the extent needed for bank service charges or minimum balance requirements under this exception.",
    "rule": "Ill. R. Prof’l Conduct 1.15(c) — General Duties Regarding Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_gift",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A bequest to my daughter",
    "from": "Eve Marsh",
    "role": "Estate associate",
    "body": "An unrelated client asks me to draft a will leaving my daughter a substantial sum. Neither of us is related to the client. May I draft it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline to prepare that instrument."
      },
      {
        "grade": "wrong",
        "text": "Draft it because the client suggested it.",
        "why": "The drafting prohibition is independent of solicitation."
      },
      {
        "grade": "wrong",
        "text": "Draft it if my daughter is absent.",
        "why": "Attendance has no effect on the relationship."
      }
    ],
    "explanation": "Preparing a substantial gift to a lawyer’s child is covered. The specified family exception does not apply to this unrelated client.",
    "rule": "Ill. R. Prof’l Conduct 1.8(c) — Conflict Of Interest: Current Clients: Specific Rules",
    "ruleNumber": "1.8",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_attachment",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Wrong folder on the shared drive",
    "from": "Eve Marsh",
    "role": "Associate",
    "body": "Opposing counsel shared a folder with me. The cover note and files make it clear that the folder was meant for counsel in an unrelated case. What does Illinois require?",
    "choices": [
      {
        "grade": "correct",
        "text": "Promptly notify the sender of receipt."
      },
      {
        "grade": "wrong",
        "text": "Wait to see whether the material helps us.",
        "why": "Usefulness has no bearing on notice."
      },
      {
        "grade": "wrong",
        "text": "Notify our IT department alone.",
        "why": "Internal escalation cannot substitute for notifying the sender."
      }
    ],
    "explanation": "The rule reaches electronically stored information. Prompt notice is required once you know the transmission was inadvertent.",
    "rule": "Ill. R. Prof’l Conduct 4.4(b) — Respect For Rights Of Third Persons",
    "ruleNumber": "4.4",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_security",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Securing next month’s work",
    "from": "Cam Frost",
    "role": "Partner",
    "body": "A client pays $7,500 solely as security for future hourly services. Who owns that security retainer before we earn anything?",
    "choices": [
      {
        "grade": "correct",
        "text": "The client owns it and we hold it in trust."
      },
      {
        "grade": "wrong",
        "text": "The firm owns it upon accepting the matter.",
        "why": "That misclassifies a security retainer."
      },
      {
        "grade": "wrong",
        "text": "We may choose the account based on cash flow.",
        "why": "Purpose and ownership govern placement."
      }
    ],
    "explanation": "The security retainer remains client property until applied to earned fees or expenses. Record it in the client trust account.",
    "rule": "Ill. R. Prof’l Conduct 1.5(d)(4) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_fixed",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "One price for a formation",
    "from": "Tom Rose",
    "role": "Trust clerk",
    "body": "This agreement is a true fixed fee under Illinois Rule 1.5 for a defined formation service. It is paid in full in advance. Where do I deposit it?",
    "choices": [
      {
        "grade": "correct",
        "text": "In the lawyer’s general or other lawyer-owned account."
      },
      {
        "grade": "wrong",
        "text": "Always in trust until formation is complete.",
        "why": "Illinois distinguishes a fixed fee from funds securing payment."
      },
      {
        "grade": "wrong",
        "text": "Split equally between trust and operating.",
        "why": "The rule provides no automatic half-and-half arrangement."
      }
    ],
    "explanation": "Illinois directs a qualifying fixed fee to a lawyer-owned account. Account placement does not extinguish applicable refund rights.",
    "rule": "Ill. R. Prof’l Conduct 1.15(d) — General Duties Regarding Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_calendar",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The archive date",
    "from": "Tom Rose",
    "role": "Trust clerk",
    "body": "The final trust transfer was in May. Representation ended the following December. How long do we preserve the matter’s complete trust and property records under this rule?",
    "choices": [
      {
        "grade": "correct",
        "text": "Seven years after the December termination."
      },
      {
        "grade": "wrong",
        "text": "Seven years from the May transfer.",
        "why": "The rule uses termination of representation."
      },
      {
        "grade": "wrong",
        "text": "Five years from the opening deposit.",
        "why": "The duration and trigger are wrong."
      }
    ],
    "explanation": "Illinois uses the end of representation for this seven-year period even when the last transfer was earlier.",
    "rule": "Ill. R. Prof’l Conduct 1.15A(a) — Required Records",
    "ruleNumber": "1.15A",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_ledger",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Two balances agree",
    "from": "Tom Rose",
    "role": "Trust clerk",
    "body": "The bank statement and check register balance. May I skip the client ledger comparison and prepare a reconciliation just once a year?",
    "choices": [
      {
        "grade": "correct",
        "text": "Prepare and maintain three-way reports at least quarterly."
      },
      {
        "grade": "wrong",
        "text": "Reconcile two ways every month instead.",
        "why": "More frequency does not supply the missing comparison."
      },
      {
        "grade": "wrong",
        "text": "Do the third comparison only if the bank reports a discrepancy.",
        "why": "The requirement is periodic and independent of an error."
      }
    ],
    "explanation": "Illinois requires three-way reconciliation reports. Match the adjusted bank balance, register and total of individual ledgers.",
    "rule": "Ill. R. Prof’l Conduct 1.15A(b)(7) — Required Records",
    "ruleNumber": "1.15A",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_proctor",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Two defensible readings",
    "from": "Eve Marsh",
    "role": "Associate",
    "body": "A professional-duty issue is genuinely arguable. My supervisor reasonably resolved it and I acted consistently with that resolution. How does the subordinate-lawyer provision apply?",
    "choices": [
      {
        "grade": "correct",
        "text": "It protects me on that arguable issue."
      },
      {
        "grade": "wrong",
        "text": "I violate the rule whenever another reading exists.",
        "why": "The provision anticipates competing reasonable views."
      },
      {
        "grade": "wrong",
        "text": "Every order from a supervisor protects me.",
        "why": "Clear violations fall outside this exception."
      }
    ],
    "explanation": "The protection depends on an arguable professional question and a reasonable supervisory resolution. Rank alone supplies no defense.",
    "rule": "Ill. R. Prof’l Conduct 5.2(b) — Responsibilities Of A Subordinate Lawyer",
    "ruleNumber": "5.2",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_leverage",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The last line of a civil demand",
    "from": "Cam Frost",
    "role": "Partner",
    "body": "My draft threatens professional disciplinary charges to gain bargaining leverage in a civil dispute. Can I keep it if I also believe the underlying grievance deserves attention?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove the threat and assess the grievance separately."
      },
      {
        "grade": "wrong",
        "text": "Keep it whenever there is a second motive.",
        "why": "Illinois does not limit this paragraph to a sole motive."
      },
      {
        "grade": "wrong",
        "text": "Send the threat through co-counsel.",
        "why": "Participating in presenting it is also covered."
      }
    ],
    "explanation": "The Illinois provision addresses use of disciplinary charges to gain civil advantage. A separate concern about misconduct does not cure the leverage tactic.",
    "rule": "Ill. R. Prof’l Conduct 8.4(g) — Misconduct",
    "ruleNumber": "8.4",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_waiver",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Fee refund in exchange for silence",
    "from": "Tom Rose",
    "role": "Office manager",
    "body": "We settled a former client’s fee dispute. Can the agreement prohibit pursuing a complaint with the Illinois Attorney Registration and Disciplinary Commission?",
    "choices": [
      {
        "grade": "correct",
        "text": "Remove any term limiting that right."
      },
      {
        "grade": "wrong",
        "text": "Keep it because representation ended.",
        "why": "Former clients are expressly covered."
      },
      {
        "grade": "wrong",
        "text": "Limit it to complaints already filed.",
        "why": "Restricting pursuit is covered alongside filing."
      }
    ],
    "explanation": "A lawyer may not bargain away or purport to limit the right to file or pursue an ARDC complaint.",
    "rule": "Ill. R. Prof’l Conduct 8.4(h) — Misconduct",
    "ruleNumber": "8.4",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_purpose",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A special purpose for payroll",
    "from": "Cam Frost",
    "role": "Partner",
    "body": "We want a signed special purpose retainer to ease firm payroll. Every purpose the client has could be achieved with a security retainer. Do detailed disclosures alone let us use the special form?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. The required client-specific necessity is missing."
      },
      {
        "grade": "wrong",
        "text": "Yes, if all disclosure paragraphs appear.",
        "why": "The form cannot supply substantive necessity."
      },
      {
        "grade": "wrong",
        "text": "Yes, whenever cash flow is tight.",
        "why": "The relevant purpose must be the client’s."
      }
    ],
    "explanation": "Illinois reserves this form for a client purpose that a security retainer cannot accomplish. A firm’s preference is insufficient.",
    "rule": "Ill. R. Prof’l Conduct 1.5(d)(5) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_referral",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "One introduction for a quarter",
    "from": "Eve Marsh",
    "role": "Associate",
    "body": "A lawyer’s primary service was a referral. The proposed share is disproportionate to services. The total is reasonable and the client agreed to both shares, confirmed in writing. What is still required for the referral route?",
    "choices": [
      {
        "grade": "correct",
        "text": "Each lawyer assumes joint financial responsibility for the representation."
      },
      {
        "grade": "wrong",
        "text": "Only the referring lawyer guarantees the invoice.",
        "why": "Each lawyer must assume the specified responsibility."
      },
      {
        "grade": "wrong",
        "text": "Nothing, because written client approval cures the disparity.",
        "why": "Approval addresses a different condition."
      }
    ],
    "explanation": "For this nonproportional referral arrangement, joint financial responsibility is required along with the client agreement and reasonable total.",
    "rule": "Ill. R. Prof’l Conduct 1.5(f)(1) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "il_dishonesty",
    "jurisdiction": "Illinois",
    "sourceType": "illinois-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A fabricated invoice I saw myself",
    "from": "Cam Frost",
    "role": "Partner",
    "body": "I know from personal observation outside any representation that another lawyer committed a dishonest act violating Rule 8.4(c). No privilege, legal protection or assistance-program exception applies. Must I separately find a substantial fitness question under Illinois 8.3(a)?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. Inform the appropriate professional authority."
      },
      {
        "grade": "wrong",
        "text": "Wait for a separate substantial-fitness finding.",
        "why": "The Illinois trigger here is knowledge of the specified violation."
      },
      {
        "grade": "wrong",
        "text": "Report only if a criminal conviction follows.",
        "why": "Rule 8.4(c) dishonesty need not produce a conviction."
      }
    ],
    "explanation": "This Illinois reporting rule specifically identifies violations of 8.4(b) or (c). On these facts its reporting duty applies.",
    "rule": "Ill. R. Prof’l Conduct 8.3(a) — Reporting Professional Misconduct And Transfer To Disability Inactive Status",
    "ruleNumber": "8.3",
    "shelfId": "illinois",
    "sourceUrl": "https://www.illinoiscourts.gov/rules/supreme-court-rules/",
    "officialSourceLabel": "Illinois Supreme Court",
    "localSourceFile": "content/questions/us/il.md",
    "sourceLabel": "Illinois questions and answer key",
    "sourceNote": "Article VIII compilation dated November 19, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_rate",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A new rate for a familiar client",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "Our longtime client always paid $200 an hour. We’re changing that to $240. Can we rely on the exception for repeat clients and say nothing?",
    "choices": [
      {
        "grade": "correct",
        "text": "Communicate the new rate to the client."
      },
      {
        "grade": "wrong",
        "text": "Say nothing because this is an existing client.",
        "why": "The rate is changing."
      },
      {
        "grade": "wrong",
        "text": "Disclose only if the total exceeds our estimate.",
        "why": "Changes to the rate itself matter."
      }
    ],
    "explanation": "The regular-client exception applies to unchanged terms of the kind specified. Rate changes must be communicated.",
    "rule": "Minn. R. Prof. Conduct 1.5(b) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.5/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_receipt",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Original shares in the post",
    "from": "Nora Dale",
    "role": "Assistant",
    "body": "We just received our client’s stock certificates. Should we wait to notify her until we have a valuation next month?",
    "choices": [
      {
        "grade": "correct",
        "text": "Notify her promptly of receipt."
      },
      {
        "grade": "wrong",
        "text": "Wait because only currency triggers notice.",
        "why": "Securities are expressly included."
      },
      {
        "grade": "wrong",
        "text": "Notify only when we deliver the certificates.",
        "why": "Receipt creates a separate notice obligation."
      }
    ],
    "explanation": "Notice is due promptly when property arrives. Valuation and eventual delivery are separate steps.",
    "rule": "Minn. R. Prof. Conduct 1.15(c)(1) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.15/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_trial",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A familiar name in the pool",
    "from": "Theo Han",
    "role": "Trial associate",
    "body": "I know a neighbor is on the venire for my trial. May I ask our intern to sound her out about the case before jury selection?",
    "choices": [
      {
        "grade": "correct",
        "text": "Keep the inquiry within official proceedings."
      },
      {
        "grade": "wrong",
        "text": "Ask the intern to make an informal call.",
        "why": "Indirect contact is covered."
      },
      {
        "grade": "wrong",
        "text": "Approach her because she has not been seated.",
        "why": "The rule expressly reaches the pretrial venire."
      }
    ],
    "explanation": "Minnesota restricts pretrial communications with known members of the pool from which the trial jury will be chosen.",
    "rule": "Minn. R. Prof. Conduct 3.5(a) — Impartiality and Decorum of the Tribunal",
    "ruleNumber": "3.5",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/3.5/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_copies",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "The file at reception",
    "from": "Nora Dale",
    "role": "Assistant",
    "body": "A former client is here for papers we agree he is entitled to. There is an outstanding legal bill. Do we make him pay first?",
    "choices": [
      {
        "grade": "correct",
        "text": "Release the papers and pursue billing separately."
      },
      {
        "grade": "wrong",
        "text": "Hold them until half the bill is paid.",
        "why": "Partial payment is still a condition."
      },
      {
        "grade": "wrong",
        "text": "Demand only the copying charges before release.",
        "why": "Copying charges cannot be a condition either."
      }
    ],
    "explanation": "Minnesota specifically prevents conditioning return of the client’s papers on payment of fees or copying costs.",
    "rule": "Minn. R. Prof. Conduct 1.16(g) — Declining or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.16/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_service",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A year of housing advice",
    "from": "Kit Voss",
    "role": "Clinic partner",
    "body": "What annual service goal should we use when planning qualifying volunteer legal work for Minnesota attorneys?",
    "choices": [
      {
        "grade": "correct",
        "text": "Aim for at least 50 hours per lawyer."
      },
      {
        "grade": "wrong",
        "text": "Require precisely 30 hours per lawyer.",
        "why": "The local aspiration is higher and expressed as a goal."
      },
      {
        "grade": "wrong",
        "text": "Assign 50 hours across the entire partnership.",
        "why": "The aspiration is individual."
      }
    ],
    "explanation": "The rule encourages at least fifty annual hours with a substantial majority devoted to qualifying work without fee or expectation of payment.",
    "rule": "Minn. R. Prof. Conduct 6.1 — Voluntary Pro Bono Publico Service",
    "ruleNumber": "6.1",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/6.1/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_copying",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Storage vendor’s retrieval charge",
    "from": "Nora Dale",
    "role": "Assistant",
    "body": "After termination our storage vendor charged $45 to retrieve a file. The client never agreed in writing to retrieval charges. Can we pass along that reasonable cost?",
    "choices": [
      {
        "grade": "correct",
        "text": "Absorb the charge under these facts."
      },
      {
        "grade": "wrong",
        "text": "Bill it because we have a receipt.",
        "why": "A vendor receipt is no client agreement."
      },
      {
        "grade": "wrong",
        "text": "Obtain the first written agreement after termination.",
        "why": "The rule specifies agreement before termination."
      }
    ],
    "explanation": "Even reasonable duplication or retrieval costs require the client’s prior written agreement before the representation ends.",
    "rule": "Minn. R. Prof. Conduct 1.16(f) — Declining or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.16/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_wages",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Yesterday’s earned-fee withdrawal",
    "from": "Kit Voss",
    "role": "Billing partner",
    "body": "Our earned-fee withdrawal was documented correctly. The client disputed $600 the next morning, well within a reasonable time. Where does that portion belong pending resolution?",
    "choices": [
      {
        "grade": "correct",
        "text": "Restore the $600 to trust."
      },
      {
        "grade": "wrong",
        "text": "Leave it in operating because the withdrawal was proper.",
        "why": "A timely later dispute triggers restoration."
      },
      {
        "grade": "wrong",
        "text": "Restore it only after the client sues.",
        "why": "A lawsuit is unnecessary to trigger this duty."
      }
    ],
    "explanation": "Minnesota addresses disputes raised even after withdrawal. Timely objections require restoring the disputed portion until resolution.",
    "rule": "Minn. R. Prof. Conduct 1.15(b) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.15/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_owing",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Time to move earned fees",
    "from": "Nora Dale",
    "role": "Assistant",
    "body": "We earned the undisputed fee last week. I’ll withdraw it from trust within a reasonable time. What do we provide the client with that withdrawal?",
    "choices": [
      {
        "grade": "correct",
        "text": "Written notice of time, amount and purpose, plus an accounting."
      },
      {
        "grade": "wrong",
        "text": "A verbal assurance that our balance is correct.",
        "why": "Specific written notice is required."
      },
      {
        "grade": "wrong",
        "text": "A receipt showing only the amount.",
        "why": "That omits the purpose, time and accounting."
      }
    ],
    "explanation": "The withdrawal carries notice and accounting obligations. A bare transfer record does not provide all required information.",
    "rule": "Minn. R. Prof. Conduct 1.15(b) — Safekeeping Property",
    "ruleNumber": "1.15",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.15/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_worker",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "An unpaid consultant",
    "from": "Theo Han",
    "role": "Associate",
    "body": "I know a former lawyer is suspended by court order. Can we have him advise our clients directly as an unpaid independent consultant?",
    "choices": [
      {
        "grade": "correct",
        "text": "Keep him out of client legal advice."
      },
      {
        "grade": "wrong",
        "text": "Permit advice if nobody pays him.",
        "why": "The definition covers uncompensated assistance."
      },
      {
        "grade": "wrong",
        "text": "Use a contractor agreement instead of payroll.",
        "why": "Contractor status also falls within the rule."
      }
    ],
    "explanation": "The prohibition reaches legal advice by a known suspended lawyer under this arrangement regardless of the payment or job title.",
    "rule": "Minn. R. Prof. Conduct 5.8(b)(1) — Employment of Disbarred, Suspended, or Involuntarily Inactive Lawyers",
    "ruleNumber": "5.8",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/5.8/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_debtor",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The debtor thinks we are neutral",
    "from": "Theo Han",
    "role": "Collections associate",
    "body": "I represent a creditor against an unrepresented debtor. I know our interests are adverse. Is it enough to give my name without explaining the conflict?",
    "choices": [
      {
        "grade": "correct",
        "text": "Clearly disclose the adverse interests and correct the misunderstanding."
      },
      {
        "grade": "wrong",
        "text": "Say nothing unless the debtor asks.",
        "why": "Minnesota requires clear disclosure here."
      },
      {
        "grade": "wrong",
        "text": "Call myself a neutral payment coordinator.",
        "why": "That would misstate my role."
      }
    ],
    "explanation": "The local rule affirmatively addresses disclosure of adversity. Make reasonable efforts to correct any misunderstanding about whom you represent.",
    "rule": "Minn. R. Prof. Conduct 4.3(b) — Dealing with Unrepresented Person",
    "ruleNumber": "4.3",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/4.3/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_injunction",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "No one else is in chambers",
    "from": "Ivy Tran",
    "role": "Litigation partner",
    "body": "Our ex parte application describes the risk of eviction. I know the landlord granted a written extension yesterday, a material fact that weakens urgency. Do I disclose it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Tell the tribunal about the extension."
      },
      {
        "grade": "wrong",
        "text": "Wait for opposing counsel to appear.",
        "why": "There is no opposing presentation at this stage."
      },
      {
        "grade": "wrong",
        "text": "Disclose only facts supporting immediate relief.",
        "why": "The duty includes adverse material facts."
      }
    ],
    "explanation": "The judge needs all known material facts for an informed ex parte decision. The new extension goes directly to urgency.",
    "rule": "Minn. R. Prof. Conduct 3.3(d) — Candor Toward the Tribunal",
    "ruleNumber": "3.3",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/3.3/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_audit",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Evaluation for a bank",
    "from": "Kit Voss",
    "role": "Partner",
    "body": "A lender wants our evaluation of a client’s licenses. I know it will likely have a materially adverse effect on our client. The client has given no informed consent. May I provide it now?",
    "choices": [
      {
        "grade": "correct",
        "text": "Withhold the evaluation pending the client’s informed consent."
      },
      {
        "grade": "wrong",
        "text": "Proceed because the bank pays the evaluation fee.",
        "why": "The risk to the client is unchanged."
      },
      {
        "grade": "wrong",
        "text": "Send it with a general disclaimer.",
        "why": "A disclaimer cannot supply client consent."
      }
    ],
    "explanation": "An evaluation likely to have a materially adverse impact requires informed consent. Also check compatibility and confidentiality independently.",
    "rule": "Minn. R. Prof. Conduct 2.3(b) — Evaluation for Use by Third Persons",
    "ruleNumber": "2.3",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/2.3/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_private",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "An innocuous venue detail",
    "from": "Ivy Tran",
    "role": "Partner",
    "body": "A client expressly asked us to keep a nonprivileged planning detail private. I reasonably believe publication would cause no embarrassment or harm. Does Minnesota’s innocuous-information exception alone permit publication?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. The client specifically requested confidentiality."
      },
      {
        "grade": "wrong",
        "text": "Yes. The absence of privilege is sufficient.",
        "why": "Paragraph (b)(2) imposes cumulative conditions."
      },
      {
        "grade": "wrong",
        "text": "Yes. A reasonable belief in harmlessness overrides the request.",
        "why": "The client’s express instruction defeats this exception."
      }
    ],
    "explanation": "Nonprivileged status and apparent harmlessness cannot substitute for the absence of a client request to keep the information private.",
    "rule": "Minn. R. Prof. Conduct 1.6(b)(2) — Confidentiality of Information",
    "ruleNumber": "1.6",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.6/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_loan",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Delay is forcing a settlement",
    "from": "Theo Han",
    "role": "Trial associate",
    "body": "A loan is reasonably necessary to withstand a delay that would otherwise force a hardship settlement. We made no pre-engagement promise, but the client would owe repayment only if we win. May I guarantee it under this exception?",
    "choices": [
      {
        "grade": "correct",
        "text": "No. The client must remain ultimately liable regardless of outcome."
      },
      {
        "grade": "wrong",
        "text": "Yes. Hardship alone satisfies the exception.",
        "why": "The repayment condition is independently required."
      },
      {
        "grade": "wrong",
        "text": "Yes. A guarantee is always outside the assistance rule.",
        "why": "Minnesota expressly regulates this kind of guarantee."
      }
    ],
    "explanation": "The hardship exception has several conditions. Even without a prior promise the proposed win-only repayment defeats it.",
    "rule": "Minn. R. Prof. Conduct 1.8(e)(3) — Conflict of Interest: Current Clients: Specific Rules",
    "ruleNumber": "1.8",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.8/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "mn_clinic",
    "jurisdiction": "Minnesota",
    "sourceType": "minnesota-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A grocery card for next week",
    "from": "Kit Voss",
    "role": "Clinic partner",
    "body": "I represent an indigent client pro bono in pending litigation. Can I give a modest grocery card from my own funds with no prior promise, inducement to stay or request for reimbursement?",
    "choices": [
      {
        "grade": "correct",
        "text": "Yes, within the modest basic-needs gift exception."
      },
      {
        "grade": "wrong",
        "text": "Only if the client’s family reimburses me.",
        "why": "Seeking family reimbursement would violate the conditions."
      },
      {
        "grade": "wrong",
        "text": "Only court filing costs can ever be covered.",
        "why": "The Minnesota rule also allows qualifying modest gifts."
      }
    ],
    "explanation": "Food is a basic living expense. A qualifying pro bono lawyer may make this modest gift subject to the restrictions on inducements and reimbursement.",
    "rule": "Minn. R. Prof. Conduct 1.8(e)(4) — Conflict of Interest: Current Clients: Specific Rules",
    "ruleNumber": "1.8",
    "shelfId": "minnesota",
    "sourceUrl": "https://www.revisor.mn.gov/court_rules/pr/subtype/cond/id/1.8/",
    "officialSourceLabel": "Minnesota Revisor of Statutes",
    "localSourceFile": "content/questions/us/mn.md",
    "sourceLabel": "Minnesota questions and answer key",
    "sourceNote": "Amendments effective through July 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_policy",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Just below the aggregate",
    "from": "Bea Davis",
    "role": "Solo practitioner",
    "body": "I’m taking a private client with $100,000 per occurrence but only $200,000 aggregate malpractice coverage. No exemption applies. What is due at engagement?",
    "choices": [
      {
        "grade": "correct",
        "text": "Give the prescribed separate notice and obtain the client’s signature."
      },
      {
        "grade": "wrong",
        "text": "Skip notice because the per-occurrence amount qualifies.",
        "why": "The aggregate minimum also matters."
      },
      {
        "grade": "wrong",
        "text": "Put an unsigned footnote in the bill.",
        "why": "Ohio requires a separate signed form."
      }
    ],
    "explanation": "The aggregate is below $300,000. Satisfying only the $100,000 per-occurrence threshold does not avoid notice.",
    "rule": "Ohio Prof.Cond.R. 1.4(c) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_records",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Which folder gets a five-year tag?",
    "from": "Kyle Gray",
    "role": "Office administrator",
    "body": "We obtained the client’s signed insurance notice today. How long must we retain a copy under the notice rule?",
    "choices": [
      {
        "grade": "correct",
        "text": "Five years after representation ends."
      },
      {
        "grade": "wrong",
        "text": "Five years from signature.",
        "why": "The case could remain open for years after signature."
      },
      {
        "grade": "wrong",
        "text": "Only until we buy insurance.",
        "why": "A later policy does not end retention."
      }
    ],
    "explanation": "Ohio measures the five years from termination of representation. Keep the signed notice with an accurate closing date.",
    "rule": "Ohio Prof.Cond.R. 1.4(c)(1) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_calendar",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Trust reconciliation schedule",
    "from": "Leo Price",
    "role": "Bookkeeper",
    "body": "Our bank sends monthly statements. We used to reconcile every quarter. Which recurring task belongs on our Ohio calendar?",
    "choices": [
      {
        "grade": "correct",
        "text": "Perform and retain the reconciliation every month."
      },
      {
        "grade": "wrong",
        "text": "Review annually unless a client complains.",
        "why": "The required comparison is monthly."
      },
      {
        "grade": "wrong",
        "text": "Prepare it monthly and discard after review.",
        "why": "Retention is required as well."
      }
    ],
    "explanation": "Ohio requires lawyers to perform and keep monthly reconciliations of the specified account records.",
    "rule": "Ohio Prof.Cond.R. 1.15(a)(5) — Safekeeping Funds And Property",
    "ruleNumber": "1.15",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_discovery",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "A pointless records request",
    "from": "Elle West",
    "role": "Associate",
    "body": "The client wants to burden a nonparty with another demand that has no substantial purpose except embarrassment. Should I issue it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline that demand."
      },
      {
        "grade": "wrong",
        "text": "Issue it because the client will pay all costs.",
        "why": "Payment does not supply a legitimate purpose."
      },
      {
        "grade": "wrong",
        "text": "Issue it if the nonparty has a lawyer.",
        "why": "Representation does not remove the protection."
      }
    ],
    "explanation": "A lawyer may not use a measure whose only substantial purpose is embarrassing, harassing, delaying or burdening a third person.",
    "rule": "Ohio Prof.Cond.R. 4.4(a) — Respect For Rights Of Third Persons",
    "ruleNumber": "4.4",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_exit",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Four unused hours",
    "from": "Bea Davis",
    "role": "Partner",
    "body": "We withdrew from an ordinary hourly engagement, unrelated to a practice sale. Four prepaid hours remain unused. Can I leave the balance as a credit for future matters?",
    "choices": [
      {
        "grade": "correct",
        "text": "Promptly refund the unearned balance."
      },
      {
        "grade": "wrong",
        "text": "Keep the credit until year-end.",
        "why": "A routine bookkeeping delay would postpone the required refund."
      },
      {
        "grade": "wrong",
        "text": "Charge all four hours for reserving time retroactively.",
        "why": "A new label cannot turn unused hours into earned fees."
      }
    ],
    "explanation": "Withdrawal in this ordinary engagement requires a prompt refund of any unearned advance.",
    "rule": "Ohio Prof.Cond.R. 1.16(e) — Declining Or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_threat",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Pressure over a delivery contract",
    "from": "Elle West",
    "role": "Associate",
    "body": "No law compels a report. The client wants me to threaten professional misconduct allegations solely to obtain a discount in a civil dispute. Is that permitted?",
    "choices": [
      {
        "grade": "correct",
        "text": "Leave that threat out of the negotiation."
      },
      {
        "grade": "wrong",
        "text": "Use it if the demand is made privately.",
        "why": "The provision reaches threats regardless of audience."
      },
      {
        "grade": "wrong",
        "text": "Use it if we stop short of actually filing.",
        "why": "A threat itself is covered."
      }
    ],
    "explanation": "Ohio bars threats of this kind solely for civil advantage unless otherwise required by law. Evaluate genuine reporting duties on their own.",
    "rule": "Ohio Prof.Cond.R. 1.2(e) — Scope Of Representation And Allocation Of Authority Between Client And Lawyer",
    "ruleNumber": "1.2",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_fee",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The earned-on-receipt clause",
    "from": "Bea Davis",
    "role": "Partner",
    "body": "My draft calls the fee earned upon receipt. What simultaneous advice is required if I use this description?",
    "choices": [
      {
        "grade": "correct",
        "text": "Explain in writing that incomplete work may entitle the client to a partial or full refund based on value."
      },
      {
        "grade": "wrong",
        "text": "Explain possible refunds only when representation ends.",
        "why": "The timing must coincide with the fee description."
      },
      {
        "grade": "wrong",
        "text": "Promise orally to consider a refund for good cause.",
        "why": "The written advice needs to explain potential entitlement."
      }
    ],
    "explanation": "The Ohio provision addresses both timing and substance. The fee also remains subject to the separate reasonableness standard.",
    "rule": "Ohio Prof.Cond.R. 1.5(d)(3) — Fees And Expenses",
    "ruleNumber": "1.5",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_service",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A new civil defendant on the docket",
    "from": "Kyle Gray",
    "role": "Outreach coordinator",
    "body": "Our targeted letter falls within division (c). A civil complaint was filed against the recipient yesterday. This has nothing to do with bankruptcy. Is a filed complaint enough to mail it?",
    "choices": [
      {
        "grade": "correct",
        "text": "Verify completed service on the court docket first."
      },
      {
        "grade": "wrong",
        "text": "Rely on a newspaper account of the filing.",
        "why": "A report of filing cannot establish service."
      },
      {
        "grade": "wrong",
        "text": "Mail first and verify service before the intake call.",
        "why": "Verification must precede this solicitation."
      }
    ],
    "explanation": "Ohio distinguishes filing from service. Check the court docket for perfected service or completed publication before sending the communication.",
    "rule": "Ohio Prof.Cond.R. 7.3(d) — Solicitation Of Clients",
    "ruleNumber": "7.3",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_disaster",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Day twelve after the accident",
    "from": "Kyle Gray",
    "role": "Outreach coordinator",
    "body": "We are checking a written solicitation for a potential injury claim twelve days after an accident. In addition to other requirements, what does division (e) require?",
    "choices": [
      {
        "grade": "correct",
        "text": "Include the prescribed Understanding Your Rights statement."
      },
      {
        "grade": "wrong",
        "text": "Omit the statement if the letter is marked advertising.",
        "why": "Advertising labels serve a different requirement."
      },
      {
        "grade": "wrong",
        "text": "Send the statement only after the recipient retains us.",
        "why": "The statement must accompany the communication."
      }
    ],
    "explanation": "The timing and potential injury claim trigger Ohio’s specific enclosure rule. Review the rest of the solicitation requirements independently.",
    "rule": "Ohio Prof.Cond.R. 7.3(e) — Solicitation Of Clients",
    "ruleNumber": "7.3",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_lien",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A lien we know about",
    "from": "Leo Price",
    "role": "Bookkeeper",
    "body": "We have actual knowledge of a valid statutory lien on incoming settlement funds. The third party has not requested an update. Whom do we promptly notify of receipt?",
    "choices": [
      {
        "grade": "correct",
        "text": "Notify the interested client and lienholder."
      },
      {
        "grade": "wrong",
        "text": "Notify only the client until collection litigation starts.",
        "why": "A known statutory lien qualifies under this paragraph."
      },
      {
        "grade": "wrong",
        "text": "Notify only the court clerk.",
        "why": "That leaves the interested parties uninformed."
      }
    ],
    "explanation": "The known statutory lien falls within Ohio’s defined third-party interests. Prompt notice of receipt is distinct from resolving any distribution dispute.",
    "rule": "Ohio Prof.Cond.R. 1.15(d) — Safekeeping Funds And Property",
    "ruleNumber": "1.15",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_firm",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Dissolution next Friday",
    "from": "Leo Price",
    "role": "Bookkeeper",
    "body": "We still hold client funds as our partnership dissolves. May the partners leave accounting and record custody unassigned until a client asks?",
    "choices": [
      {
        "grade": "correct",
        "text": "Account promptly and arrange for one responsible lawyer to maintain the records."
      },
      {
        "grade": "wrong",
        "text": "Discard the ledgers after closing the bank account.",
        "why": "Dissolution does not end retention duties."
      },
      {
        "grade": "wrong",
        "text": "Leave it to clients to reconstruct their balances.",
        "why": "The lawyers retain responsibility."
      }
    ],
    "explanation": "Ohio expressly addresses dissolution. Former partners, managing partners or supervisory lawyers must arrange proper record custody and account for client funds.",
    "rule": "Ohio Prof.Cond.R. 1.15(f) — Safekeeping Funds And Property",
    "ruleNumber": "1.15",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_forum",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Co-counsel disagrees over division",
    "from": "Bea Davis",
    "role": "Partner",
    "body": "We have a fee division dispute between lawyers under Rule 1.5. Our local bar association has no procedure to resolve it. Where does this rule send us?",
    "choices": [
      {
        "grade": "correct",
        "text": "Refer it to the Ohio State Bar Association for mediation or arbitration."
      },
      {
        "grade": "wrong",
        "text": "Let the lawyer holding the check decide.",
        "why": "Possession does not resolve the fee dispute."
      },
      {
        "grade": "wrong",
        "text": "Require the client to adjudicate our shares.",
        "why": "The rule identifies a bar dispute process."
      }
    ],
    "explanation": "The state bar procedure is the fallback when a local association or its dispute procedure is unavailable.",
    "rule": "Ohio Prof.Cond.R. 1.5(f) — Fees And Expenses",
    "ruleNumber": "1.5",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_signatures",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Two firms at closing",
    "from": "Elle West",
    "role": "Associate",
    "body": "We divided a contingent fee with another firm. There is no court approval of the division. The client signed a compliant closing statement and our lead lawyer signed. Must the other participating lawyer sign too?",
    "choices": [
      {
        "grade": "correct",
        "text": "Yes. Obtain the signature of each lawyer as well as the client’s."
      },
      {
        "grade": "wrong",
        "text": "No. One lawyer signs for everyone.",
        "why": "The exception for court approval does not apply here."
      },
      {
        "grade": "wrong",
        "text": "No. The client’s earlier written consent replaces closing signatures.",
        "why": "The two requirements are separate."
      }
    ],
    "explanation": "Without court approval of the division, this paragraph requires a compliant written closing statement signed by the client and each lawyer.",
    "rule": "Ohio Prof.Cond.R. 1.5(e)(3) — Fees And Expenses",
    "ruleNumber": "1.5",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_mediator",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A counterclaim after mediation",
    "from": "Bea Davis",
    "role": "Trial partner",
    "body": "Our joint clients now want me to pursue a counterclaim for one against the other in the same proceeding. Both freely consented in writing after independent advice. May I accept?",
    "choices": [
      {
        "grade": "correct",
        "text": "Decline that role despite the consents."
      },
      {
        "grade": "wrong",
        "text": "Accept because the claim arose after mediation.",
        "why": "Timing does not remove the same-proceeding bar."
      },
      {
        "grade": "wrong",
        "text": "Accept if both clients pay equal fees.",
        "why": "Fee equality cannot cure this conflict."
      }
    ],
    "explanation": "Ohio bars representation involving one client’s claim against another client the lawyer represents in the same proceeding, even with consent.",
    "rule": "Ohio Prof.Cond.R. 1.7(c)(2) — Conflict Of Interest: Current Clients",
    "ruleNumber": "1.7",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "oh_fraud",
    "jurisdiction": "Ohio",
    "sourceType": "ohio-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A disclosure required by Rule 4.1",
    "from": "Elle West",
    "role": "Associate",
    "body": "We have established that Rule 4.1 requires a limited disclosure to avoid assisting a client’s fraudulent act. I reasonably believe disclosure of one confidential fact is necessary to comply. What does the Ohio confidentiality rule require?",
    "choices": [
      {
        "grade": "correct",
        "text": "Reveal the necessary fact within the limits of that duty."
      },
      {
        "grade": "wrong",
        "text": "Treat disclosure as optional whenever a fact is confidential.",
        "why": "Division (d) is mandatory when needed for compliance."
      },
      {
        "grade": "wrong",
        "text": "Disclose all confidential material about the deal.",
        "why": "Necessity limits the scope."
      }
    ],
    "explanation": "Ohio ties mandatory disclosure to compliance with Rules 3.3 and 4.1. The premise establishes that duty here. Limit disclosure to what is reasonably necessary.",
    "rule": "Ohio Prof.Cond.R. 1.6(d) — Confidentiality Of Information",
    "ruleNumber": "1.6",
    "shelfId": "ohio",
    "sourceUrl": "https://www.supremecourt.ohio.gov/docs/LegalResources/Rules/ProfConduct/profConductRules.pdf",
    "officialSourceLabel": "Supreme Court of Ohio",
    "localSourceFile": "content/questions/us/oh.md",
    "sourceLabel": "Ohio questions and answer key",
    "sourceNote": "Amended effective January 1, 2026. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_insurance",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Opening an uninsured practice",
    "from": "Alex Wong",
    "role": "Solo practitioner",
    "body": "I’m uninsured, subject to Washington’s disclosure rule and starting a private matter today. The client already knows me. What paperwork is due?",
    "choices": [
      {
        "grade": "correct",
        "text": "Give written notice by the start and promptly obtain written informed consent."
      },
      {
        "grade": "wrong",
        "text": "Mention it during the first monthly call.",
        "why": "Oral disclosure after work starts misses both form and timing."
      },
      {
        "grade": "wrong",
        "text": "Wait for the client to ask.",
        "why": "The disclosure obligation is affirmative."
      }
    ],
    "explanation": "Personal familiarity does not replace timely written disclosure and informed consent when coverage is below the applicable minimum.",
    "rule": "Wash. RPC 1.4(c)(1) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_04_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_cash",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Courier at the front desk",
    "from": "Mo Bell",
    "role": "Bookkeeper",
    "body": "A client is entitled to cleared funds and wants a trust check made out to cash. What should I prepare?",
    "choices": [
      {
        "grade": "correct",
        "text": "A check to a named payee."
      },
      {
        "grade": "wrong",
        "text": "A cash check with the file number on the memo line.",
        "why": "A memo cannot replace a named payee."
      },
      {
        "grade": "wrong",
        "text": "A cash withdrawal with a signed receipt.",
        "why": "A receipt cannot cure a cash withdrawal."
      }
    ],
    "explanation": "Washington requires a named payee and withdrawal by check or electronic transfer. Verify the intended recipient before releasing the money.",
    "rule": "Wash. RPC 1.15A(h)(5) — Safeguarding Property",
    "ruleNumber": "1.15A",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_15A_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_service",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Clinic nights",
    "from": "Ada Banks",
    "role": "Volunteer coordinator",
    "body": "Ten three-hour shifts this year would give each Washington lawyer 30 hours of qualifying free legal services. How does that compare with the rule’s aspiration?",
    "choices": [
      {
        "grade": "correct",
        "text": "It reaches the annual 30-hour target."
      },
      {
        "grade": "wrong",
        "text": "It falls 20 hours short of a required minimum.",
        "why": "The Washington rule sets a different aspirational target."
      },
      {
        "grade": "wrong",
        "text": "The rule measures the entire office together.",
        "why": "The goal applies individually."
      }
    ],
    "explanation": "Washington encourages each lawyer to aim for at least thirty hours of pro bono service a year.",
    "rule": "Wash. RPC 6.1 — Pro Bono Publico Service",
    "ruleNumber": "6.1",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_06_01_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_file",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Retiring our old ledger",
    "from": "Mo Bell",
    "role": "Bookkeeper",
    "body": "We’re moving to electronic trust records. What minimum retention period under RPC 1.15B goes on the checklist?",
    "choices": [
      {
        "grade": "correct",
        "text": "Seven years after the recorded events."
      },
      {
        "grade": "wrong",
        "text": "Five years after the file opens.",
        "why": "Neither the period nor the starting point is correct."
      },
      {
        "grade": "wrong",
        "text": "Keep only the latest reconciliation.",
        "why": "The rule requires the underlying records as well."
      }
    ],
    "explanation": "Electronic and manual records are permitted. The seven-year retention clock follows the events the records document.",
    "rule": "Wash. RPC 1.15B(a) — Required Trust Account Records",
    "ruleNumber": "1.15B",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_15B_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_hearing",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 1,
    "gold": 35,
    "subject": "Motion to withdraw denied",
    "from": "Sam Reed",
    "role": "Trial lawyer",
    "body": "The judge expressly ordered me to keep representing the client despite good cause to leave. The order stands. Can I skip the next hearing?",
    "choices": [
      {
        "grade": "correct",
        "text": "Continue representation as ordered."
      },
      {
        "grade": "wrong",
        "text": "Stop once the client receives notice.",
        "why": "Notice does not displace the order."
      },
      {
        "grade": "wrong",
        "text": "Send the clerk our withdrawal letter instead.",
        "why": "The tribunal has already required continued representation."
      }
    ],
    "explanation": "Good cause alone does not override a tribunal’s direction to continue. Seek appropriate relief while complying with the order.",
    "rule": "Wash. RPC 1.16(c) — Declining Or Terminating Representation",
    "ruleNumber": "1.16",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_16_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_lapse",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Policy expired yesterday",
    "from": "Alex Wong",
    "role": "Solo practitioner",
    "body": "My policy lapsed during an ongoing covered engagement. No exception applies. What must I accomplish within 30 days of the lapse to avoid withdrawal under this provision?",
    "choices": [
      {
        "grade": "correct",
        "text": "Restore qualifying coverage or give written notice and obtain written informed consent within that window."
      },
      {
        "grade": "wrong",
        "text": "File a new insurance application by day 30.",
        "why": "An application alone supplies no coverage."
      },
      {
        "grade": "wrong",
        "text": "Record the client’s oral approval in my own notes.",
        "why": "The rule requires the client’s written informed consent."
      }
    ],
    "explanation": "The 30-day period runs from lapse or termination. Without timely replacement or completed notice and consent, the rule directs withdrawal.",
    "rule": "Wash. RPC 1.4(c)(1) — Communication",
    "ruleNumber": "1.4",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_04_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_annual",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The escrow that barely moves",
    "from": "Mo Bell",
    "role": "Bookkeeper",
    "body": "We have held a client’s escrow funds for a full year with no distribution or request for an accounting. May we wait until closing next spring?",
    "choices": [
      {
        "grade": "correct",
        "text": "Provide a written accounting now."
      },
      {
        "grade": "wrong",
        "text": "Wait because there was no transaction.",
        "why": "Continuing custody triggers the annual requirement."
      },
      {
        "grade": "wrong",
        "text": "Give an oral balance at the next meeting.",
        "why": "The accounting must be written."
      }
    ],
    "explanation": "Washington requires a written accounting at least annually while holding funds, with separate prompt duties following distribution or a request.",
    "rule": "Wash. RPC 1.15A(e) — Safeguarding Property",
    "ruleNumber": "1.15A",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_15A_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_firm",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Supervising a legal technician",
    "from": "Sam Reed",
    "role": "Supervising lawyer",
    "body": "I directly supervise a limited license legal technician (LLLT) in an authorized practice area. Does the technician’s own license end my oversight duties?",
    "choices": [
      {
        "grade": "correct",
        "text": "Make reasonable efforts to ensure conduct fits both sets of professional obligations."
      },
      {
        "grade": "wrong",
        "text": "Rely entirely on the technician’s license.",
        "why": "Direct supervision creates an independent duty."
      },
      {
        "grade": "wrong",
        "text": "Monitor only the duties that apply to lawyers.",
        "why": "The rule also refers to obligations directly applicable to the technician."
      }
    ],
    "explanation": "A supervising lawyer must account for both the lawyer’s responsibilities and the LLLT’s own professional obligations.",
    "rule": "Wash. RPC 5.10(b) — Responsibilities Regarding Other Legal Practitioners",
    "ruleNumber": "5.10",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_05_10_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_guaranty",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "The ferry purchase closes at noon",
    "from": "Mo Bell",
    "role": "Bookkeeper",
    "body": "The bank shows provisional credit for our buyer’s check. It has not cleared or been collected. We have no written guarantee arrangement with the bank. Can we wire the price?",
    "choices": [
      {
        "grade": "correct",
        "text": "Wait for clearing and collection."
      },
      {
        "grade": "wrong",
        "text": "Wire because the bank shows available funds.",
        "why": "Provisional availability is insufficient."
      },
      {
        "grade": "wrong",
        "text": "Rely on the buyer’s personal guarantee.",
        "why": "That is not the specified lawyer-bank agreement."
      }
    ],
    "explanation": "Absent the narrow written bank arrangement, Washington requires collection and clearance before disbursement.",
    "rule": "Wash. RPC 1.15A(h)(7) — Safeguarding Property",
    "ruleNumber": "1.15A",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_15A_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_oldclient",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "Opposite sides of the lease",
    "from": "Alex Wong",
    "role": "Partner",
    "body": "I negotiated a lease for the tenant last year. Now the landlord asks me to challenge that same lease against the former client. Whose consent matters under RPC 1.9(a)?",
    "choices": [
      {
        "grade": "correct",
        "text": "Obtain the former client’s informed consent confirmed in writing or decline."
      },
      {
        "grade": "wrong",
        "text": "Get consent only from the new client.",
        "why": "The former client holds this protection."
      },
      {
        "grade": "wrong",
        "text": "Proceed once the prior invoice is paid.",
        "why": "Closing the old account does not remove duties in the same matter."
      }
    ],
    "explanation": "The engagement would be materially adverse in the very matter you handled. The former client’s informed consent must be confirmed in writing.",
    "rule": "Wash. RPC 1.9(a) — Duties To Former Clients",
    "ruleNumber": "1.9",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_09_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_mistake",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "A release before lunch",
    "from": "Sam Reed",
    "role": "Trial lawyer",
    "body": "An unrepresented former client alleges a missed deadline. Before I settle this possible malpractice claim, is a quick oral suggestion to call another lawyer enough?",
    "choices": [
      {
        "grade": "correct",
        "text": "Advise in writing about independent advice and allow a reasonable opportunity to obtain it."
      },
      {
        "grade": "wrong",
        "text": "Obtain a notarized release instead.",
        "why": "Notarization supplies neither advice nor time."
      },
      {
        "grade": "wrong",
        "text": "Proceed because representation has ended.",
        "why": "The protection covers former clients."
      }
    ],
    "explanation": "Washington requires written advice about the desirability of consulting independent counsel and a real opportunity to do so.",
    "rule": "Wash. RPC 1.8(h)(2) — Conflict Of Interest: Current Clients: Specific Rules",
    "ruleNumber": "1.8",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_08_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_report",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 2,
    "gold": 45,
    "subject": "What does the reporting rule say?",
    "from": "Ada Banks",
    "role": "Ethics coordinator",
    "body": "I know of serious dishonesty by another lawyer that meets the substantial-question threshold. No confidentiality issue applies. How does Washington RPC 8.3(a) phrase reporting?",
    "choices": [
      {
        "grade": "correct",
        "text": "It says I should inform the appropriate professional authority."
      },
      {
        "grade": "wrong",
        "text": "It says I must inform the authority in every such instance.",
        "why": "The local text uses “should” here."
      },
      {
        "grade": "wrong",
        "text": "It directs me only to the lawyer’s employer.",
        "why": "An internal employer is not the designated professional authority."
      }
    ],
    "explanation": "Read the local verb carefully. Washington recommends reporting in this paragraph. Check any separate obligations before acting.",
    "rule": "Wash. RPC 8.3(a) — Reporting Professional Misconduct",
    "ruleNumber": "8.3",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_08_03_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_flat",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Flat fee for a name change",
    "from": "Alex Wong",
    "role": "Partner",
    "body": "Before paying, a client signed an understandable agreement covering all RPC 1.5(f)(2) terms, including immediate ownership, no trust deposit, termination and possible refund. Where does this qualifying flat fee go?",
    "choices": [
      {
        "grade": "correct",
        "text": "Outside trust on receipt, subject to any refund due."
      },
      {
        "grade": "wrong",
        "text": "Into trust until the last service is complete.",
        "why": "The compliant advance agreement changes ownership on receipt."
      },
      {
        "grade": "wrong",
        "text": "Outside trust with no possible refund.",
        "why": "Ownership on receipt does not eliminate potential refunds."
      }
    ],
    "explanation": "Washington’s specific signed flat-fee arrangement makes the payment lawyer property on receipt. Early termination may still require returning part.",
    "rule": "Wash. RPC 1.5(f)(2) — Fees",
    "ruleNumber": "1.5",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_05_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_hazard",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "A failed alarm at a care home",
    "from": "Sam Reed",
    "role": "Associate",
    "body": "Confidential engineering data shows a malfunction will cause reasonably certain serious bodily harm tonight without a warning. No crime is suspected. Limited disclosure is reasonably necessary. Does that distinction matter?",
    "choices": [
      {
        "grade": "correct",
        "text": "Make the disclosure reasonably necessary to prevent the harm."
      },
      {
        "grade": "wrong",
        "text": "Keep silent because nobody committed a crime.",
        "why": "This Washington provision has no criminal-act prerequisite."
      },
      {
        "grade": "wrong",
        "text": "Treat disclosure as wholly discretionary.",
        "why": "Paragraph (b)(1) uses mandatory language."
      }
    ],
    "explanation": "Washington requires limited disclosure to prevent reasonably certain death or substantial bodily harm even in this accidental setting.",
    "rule": "Wash. RPC 1.6(b)(1) — Confidentiality Of Information",
    "ruleNumber": "1.6",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_06_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  },
  {
    "id": "wa_contested",
    "jurisdiction": "Washington",
    "sourceType": "washington-style",
    "difficulty": 3,
    "gold": 60,
    "subject": "Two claims to the same escrow",
    "from": "Mo Bell",
    "role": "Bookkeeper",
    "body": "A client and a third party dispute $9,000 of a $60,000 escrow. Both agree $51,000 is due to the client now. May I simply leave the entire account frozen indefinitely?",
    "choices": [
      {
        "grade": "correct",
        "text": "Disburse $51,000, hold $9,000 in trust and take reasonable steps toward resolution."
      },
      {
        "grade": "wrong",
        "text": "Pay the full balance to the person who hired us.",
        "why": "The adverse claim requires protection."
      },
      {
        "grade": "wrong",
        "text": "Disburse $51,000 and ignore the dispute forever.",
        "why": "Washington also requires reasonable action to resolve it."
      }
    ],
    "explanation": "Safeguard only the disputed portion, release the rest promptly and work toward a resolution. Interpleader may be appropriate depending on the circumstances.",
    "rule": "Wash. RPC 1.15A(g) — Safeguarding Property",
    "ruleNumber": "1.15A",
    "shelfId": "washington",
    "sourceUrl": "https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_01_15A_00.pdf",
    "officialSourceLabel": "Washington Courts",
    "localSourceFile": "content/questions/us/wa.md",
    "sourceLabel": "Washington questions and answer key",
    "sourceNote": "Collected September 27, 2026 with amendment notes through September 1, 2025. Original practice exercise. Check later amendments. Independent practitioner review pending."
  }
];
