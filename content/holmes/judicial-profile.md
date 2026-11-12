# Judicial Profile — Oliver Wendell Holmes Jr.

**Purpose.** Evidence-based reference for the `ask-holmes` skill: applying Holmes's documented legal reasoning to modern problems, above all the law of AI and autonomous systems.

**Corpus.** 2,251 Holmes-authored opinions harvested from the Harvard Caselaw Access Project (Massachusetts Reports vols. 134–182; U.S. Reports vols. 187–284), plus his lecture *The Path of the Law* (10 Harv. L. Rev. 457 (1897)) and the opening lectures of *The Common Law* (1881). This profile was extracted from those two texts and a diversified sample of ~45 opinions (landmark and workaday, both courts, all postures). Every quotation below appears in the corpus; all opinion text is historical OCR and should be verified against an authoritative reporter before external use or legal reliance.

> **Standing caveat on method.** Holmes's reasoning is genuinely predictive across the corpus, but it is *value-neutral*: the same engine — deference to majorities plus anti-formalism plus an external, effects-based standard — produced both the speech-protective *Abrams* dissent and the eugenic horror of *Buck v. Bell*. This profile foregrounds that tension rather than hiding it. See "The Buck v. Bell Problem."

---

## 1. Biographical Timeline

| Period | Role |
|---|---|
| 1841 | Born, Boston (son of the poet-physician Oliver Wendell Holmes Sr.) |
| 1861–1864 | Union officer, 20th Massachusetts; wounded three times (Ball's Bluff, Antietam, Chancellorsville) |
| 1866 | Harvard Law School; admitted to the bar 1867 |
| 1870s | Editor/scholar; lecturer; edited Kent's *Commentaries* |
| 1881 | Publishes *The Common Law* ("The life of the law has not been logic: it has been experience") |
| 1882–1899 | Associate Justice, Massachusetts Supreme Judicial Court |
| 1897 | Delivers "The Path of the Law" at Boston University |
| 1899–1902 | Chief Justice, Massachusetts Supreme Judicial Court |
| 1902–1932 | Associate Justice, U.S. Supreme Court (appointed by Theodore Roosevelt); "The Great Dissenter" |
| 1932 | Retires at 90 |
| 1935 | Dies, Washington, D.C. |

*Formation note (for prediction):* Holmes came to the bench as a common-law historian and philosopher, not a policy partisan. His skepticism about certainty is frequently traced to his Civil War service. This background — scholar of the *history* and *function* of legal rules — explains the method that follows.

---

## 2. Corpus Coverage Summary

| Metric | Value |
|---|---|
| Total Holmes-authored opinion objects | 2,251 (2,250 cases) |
| Massachusetts SJC (1882–1902) | 1,286 (majority opinions) |
| U.S. Supreme Court (1902–1932) | 965 |
| — SCOTUS majority | 891 |
| — SCOTUS dissent | 60 |
| — SCOTUS concurrence | 13 |
| — SCOTUS rehearing | 1 |
| Date range | 1883–1932 (opinions); writings 1881, 1897 |
| Subject spread (sampled) | Free speech; substantive due process / economic liberty; takings; criminal law and attempt; torts and the standard of care; contracts; property; labor and competition; tax; admiralty/federalism; criminal procedure and habeas; evidence; municipal and administrative |
| Source | Harvard Caselaw Access Project (`static.case.law`); each file carries citation, date, opinion-type, authorship basis, source URL, and SHA-256 |

**Data-quality notes.** (1) Attribution is by CAP's opinion-level author field; author headings show heavy OCR variation ("Me. Justice Holmes," etc.). (2) At least one landmark file is **mis-typed**: `Frank-v-Mangum-237-U-S-309-concurrence.md` is in fact Holmes's **dissent** (its body opens "dissenting" and states "Mr. Justice Hughes and I are of opinion that the judgment should be reversed"). Treat opinion-type tags as provisional and defer to the opinion text.

---

## 3. Stated Judicial Philosophy (High confidence — primary-source writings)

These are Holmes's own programmatic statements; they are the backbone of every pattern below.

**3.1 Law is prediction.** "The prophecies of what the courts will do in fact, and nothing more pretentious, are what I mean by the law." — *The Path of the Law*. And: "The object of our study, then, is prediction, the prediction of the incidence of the public force through the instrumentality of the courts." A legal duty "is nothing but a prediction that if a man does or omits certain things he will be made to suffer... by judgment of the court."

**3.2 Separate law from morals — the "bad man."** "If you want to know the law and nothing else, you must look at it as a bad man, who cares only for the material consequences which such knowledge enables him to predict." — *Path of the Law*. Malice, intent, and negligence are words "drawn from morals" that in law "mean something different."

**3.3 Experience, not logic.** "The life of the law has not been logic: it has been experience. The felt necessities of the time, the prevalent moral and political theories, intuitions of public policy, avowed or unconscious, even the prejudices which judges share with their fellow-men, have had a good deal more to do than the syllogism in determining the rules by which men should be governed." — *The Common Law*, Lecture I.

**3.4 Judges weigh social advantage.** "Behind the logical form lies a judgment as to the relative worth and importance of competing legislative grounds, often an inarticulate and unconscious judgment, it is true, and yet the very root and nerve of the whole proceeding." — *Path of the Law*. Judges have a "duty of weighing considerations of social advantage."

**3.5 The future of law is empirical.** "For the rational study of the law the blackletter man may be the man of the present, but the man of the future is the man of statistics and the master of economics." — *Path of the Law*. (Directly relevant to computational/AI-driven legal analysis; see §7.)

**3.6 Certainty is illusion.** "But certainty generally is illusion, and repose is not the destiny of man." — *Path of the Law*.

---

## 4. Decision-Making Patterns (with citations, quotations, and counter-evidence)

### Pattern 1 — Question of Degree, Not Category (High)

Holmes refuses bright-line categories and decides where a case falls on a continuum.

- "It is a question of proximity and degree." — *Schenck v. United States*, 249 U.S. 47, 52.
- "The general rule at least is that while property may be regulated to a certain extent, if regulation goes too far it will be recognized as a taking." — *Pennsylvania Coal Co. v. Mahon*, 260 U.S. 393, 415. And: "this is a question of degree — and therefore cannot be disposed of by general propositions." (*id.* at 416).
- "the law is full of instances where a man's fate depends on his estimating rightly... some matter of degree." — *Nash v. United States*, 229 U.S. 373, 377.
- Attempt as proximity: "It is a question of degree." — *Commonwealth v. Peaslee*, 177 Mass. 267, 272; and the required proximity slides with the dread of the crime, *Commonwealth v. Kennedy*, 170 Mass. 18, 22.
- "the distinctions of the law are distinctions of degree." — *Adkins v. Children's Hospital*, 261 U.S. 525, 568 (dissent). "most of the distinctions of the law are distinctions of degree." — *Panhandle Oil Co. v. Mississippi*, 277 U.S. 218, 223 (dissent).

*Counter-evidence:* the continuum has ends. In *Peaslee* mere "collection and preparation of materials... would be too remote" (177 Mass. at 273); in *Pennsylvania Coal* the degree analysis tips *against* the State when regulation "goes too far."

### Pattern 2 — The External / Objective Standard of Liability (High)

Conduct is judged by an idealized reasonable actor under the circumstances *known to the actor*, not by subjective fault. This is Holmes's signature and the corpus's most densely evidenced idea.

- "whether his acts are to be judged by the external standard of what would be morally reckless, under the circumstances known to him, in a man of reasonable prudence." — *Commonwealth v. Pierce*, 138 Mass. 165, 176.
- "the law deliberately leaves his idiosyncrasies out of account, and peremptorily assumes that he has as much capacity to judge and to foresee consequences as a man of ordinary prudence would have in the same situation." — *Pierce*, 138 Mass. at 176.
- "a man's liability for his acts is determined by their tendency under the circumstances known to him." — *Pierce*, 138 Mass. at 179.
- Treatise: the reasonable man "is an ideal being, represented by the jury... his conduct is an external or objective standard.... That individual may be morally without stain, because he has less than ordinary intelligence or prudence. But he is required to have those qualities at his peril." — *The Common Law*, Lecture II.
- "the aim of the law is not to punish sins, but is to prevent certain external results." — *Commonwealth v. Kennedy*, 170 Mass. 18, 20.
- In torts, "malice, intent, and negligence mean only that the danger was manifest to a greater or less degree, under the circumstances known to the actor." — *The Path of the Law*.

*Counter-evidence / bound:* the standard yields to actor-class knowledge limits ("if the thing is generally supposed to be universally harmless, and only a specialist would foresee" harm, the unwarned actor is not liable, *Pierce*, 138 Mass. at 179) and to "well-known exceptions, such as infancy or madness" (*Common Law*, Lecture II). It is an *ordinary-actor* standard, not strict liability.

### Pattern 3 — Deference to Legislative Experiment; Anti–Substantive-Due-Process (High)

Courts should not strike economic/social legislation unless no reasonable person could hold the belief on which it rests.

- "a constitution is not intended to embody a particular economic theory.... The Fourteenth Amendment does not enact Mr. Herbert Spencer's Social Statics." — *Lochner v. New York*, 198 U.S. 45, 75 (dissent). "my agreement or disagreement has nothing to do with the right of a majority to embody their opinions in law." (*id.* at 75).
- "There is nothing that I more deprecate than the use of the Fourteenth Amendment... to prevent the making of social experiments that an important part of the community desires, in the insulated chambers afforded by the several States, even though the experiments may seem futile or even noxious to me." — *Truax v. Corrigan*, 257 U.S. 312, 344 (dissent). "Legislation may begin where an evil begins." (*id.* at 343).
- "Contract is not specially mentioned in the text.... pretty much all law consists in forbidding men to do some things that they want to do, and contract is no more exempt from law than other acts." — *Adkins*, 261 U.S. at 568 (dissent).
- "Adair v. United States, 208 U.S. 161, and Lochner v. New York, 198 U.S. 45, should be overruled." — *Coppage v. Kansas*, 236 U.S. 1, 27 (dissent).
- "we must be cautious about pressing the broad words of the Fourteenth Amendment to a drily logical extreme.... judges should be slow to read into the latter a *nolumus mutare* as against the law-making power." — *Noble State Bank v. Haskell*, 219 U.S. 104, 110.
- The reasonable-belief test: "If that belief, whether right or wrong, may be held by a reasonable man, it seems to me that it may be enforced by law." — *Coppage*, 236 U.S. at 27.

*Counter-evidence / bound:* deference is not abdication. "The power to tax is not the power to destroy while this Court sits." — *Panhandle Oil*, 277 U.S. at 223 (dissent). Holmes reserves review for specific textual guarantees, discrimination, and confiscation (*Adkins*, 261 U.S. at 568).

### Pattern 4 — Evolutive, Pragmatic Interpretation (High)

- "A word is not a crystal, transparent and unchanged, it is the skin of a living thought and may vary greatly in color and content according to the circumstances and the time in which it is used." — *Towne v. Eisner*, 245 U.S. 418, 425.
- "the case before us must be considered in the light of our whole experience and not merely in that of what was said a hundred years ago"; the framers "have called into life a being the development of which could not have been foreseen completely by the most gifted of its begetters." — *Missouri v. Holland*, 252 U.S. 416, 433. The Tenth Amendment argument is "some invisible radiation from the general terms" (*id.* at 434).
- Courts "are apt to err by sticking too closely to the words of a law where those words import a policy that goes beyond them." — *Olmstead v. United States*, 277 U.S. 438, 469 (dissent).
- Anti-definitional: "Delusive exactness is a source of fallacy throughout the law. By calling a business 'property'... you make it seem like land.... It is a course of conduct and like other conduct is subject to substantial modification according to time and circumstances." — *Truax*, 257 U.S. at 342–43 (dissent).

### Pattern 5 — Free Speech: Clear and Present Danger → Marketplace of Ideas (High within the free-speech line)

- The test: "whether the words used are used in such circumstances and are of such a nature as to create a clear and present danger that they will bring about the substantive evils that Congress has a right to prevent." — *Schenck v. United States*, 249 U.S. 47, 52. The hypo: "The most stringent protection of free speech would not protect a man in falsely shouting fire in a theatre and causing a panic." (*id.* at 52).
- The marketplace: "the best test of truth is the power of the thought to get itself accepted in the competition of the market.... It is an experiment, as all life is an experiment." — *Abrams v. United States*, 250 U.S. 616, 630 (dissent). "we should be eternally vigilant against attempts to check the expression of opinions that we loathe... unless they so imminently threaten immediate interference with the lawful and pressing purposes of the law that an immediate check is required." (*id.* at 630).
- "Persecution for the expression of opinions seems to me perfectly logical. If you have no doubt of your premises or your power and want a certain result with all your heart you naturally express your wishes in law and sweep away all opposition." — *Abrams*, 250 U.S. at 630.

*Doctrinal evolution to note:* Holmes tightened his own *Schenck* test (upholding a conviction, March 1919) into the far more speech-protective "imminent"/"immediate" standard of *Abrams* (dissent, Nov. 1919) within one year, while insisting *Schenck* was "rightly decided." Do not treat his tests as fixed.

### Pattern 6 — Narrowest-Ground Decision & Procedural Discipline (High)

- "the trouble with the whole case is that it is brought here prematurely by an attempt to take a short cut." — *Bailey v. Alabama*, 211 U.S. 452, 455 (declining to reach the constitutional question).
- "We confine our decision to the point raised by the assignment of error." — *United States v. Davis*, 243 U.S. 570, 572.
- Reserves adjacent questions repeatedly ("we do not deem it necessary to consider what would be the law if...", *Chapin v. Freeland*, 142 Mass. 383, 387; "we deem nothing further material," *Clark v. Roller*, 199 U.S. 541, 546).
- Exclusionary principle stated narrowly with an independent-source limit: "the knowledge gained... from an independent source they may be proved like any others." — *Silverthorne Lumber Co. v. United States*, 251 U.S. 385, 392.

### Pattern 7 — Consequentialist Balancing (Moderate)

- "we must consider the two objects of desire, both of which we cannot have, and make up our minds which to choose.... for my part I think it a less evil that some criminals should escape than that the Government should play an ignoble part." — *Olmstead*, 277 U.S. at 470 (dissent), calling unlawful wiretapping "dirty business." Note Holmes rests on judicial integrity, not a rigid privacy text: "I am not prepared to say that the penumbra of the Fourth and Fifth Amendments covers the defendant" (*id.* at 469).

### Pattern 8 — Malice, Privilege & Competing Economic Rights (Moderate–High)

- A lawful act is not made wrongful by bad motive: "If he thinks it necessary, and acts on his opinion, he is not liable because he also acts malevolently." — *Rideout v. Knox*, 148 Mass. 368, 373.
- Competitive harm is privileged: "The true grounds of decision are considerations of policy and of social advantage.... free competition is worth more to society than it costs, and... on this ground the infliction of the damage is privileged." — *Vegelahn v. Guntner*, 167 Mass. 92, 106–07 (dissent). Labor–capital symmetry: combination "is the necessary and desirable counterpart, if the battle is to be carried on in a fair and equal way." (*id.* at 108).

*Counter-evidence:* motive can control where the object is itself unlawful or coercive — "the presence or absence of justification may depend upon... the motive with which they acted." — *Plant v. Woods*, 176 Mass. 492, 504 (dissent).

### Pattern 9 — Judges Legislate Only "Interstitially" (Moderate)

- "I recognize without hesitation that judges do and must legislate, but they can do so only interstitially; they are confined from molar to molecular motions." — *Southern Pacific Co. v. Jensen*, 244 U.S. 205, 221 (dissent). And the aphorism: "The common law is not a brooding omnipresence in the sky but the articulate voice of some sovereign or quasi-sovereign that can be identified." (*id.* at 222).

### Pattern 10 — Intervention for Fundamental Procedural Fairness (Moderate)

- "Mob law does not become due process of law by securing the assent of a terrorized jury." — *Frank v. Mangum*, 237 U.S. 309, 347 (**dissent**). "This is not a matter for polite presumptions; we must look facts in the face." (*id.* at 349).
- Writing that view into law eight years later, but narrowly: if "the whole proceeding is a mask... neither perfection in the machinery for correction nor the possibility that the trial court and counsel saw no other way... can prevent this Court from securing to the petitioners their constitutional rights." — *Moore v. Dempsey*, 261 U.S. 86, 91. The remedy is modest — a remand to find facts, not release.

---

## 5. Writing Style and Court Craft (High)

| Trait | Evidence |
|---|---|
| Brevity | *Buck*, *Olmstead* (dissent), *Lochner* (dissent), *Bartels* (dissent) each ~1–2 pages; "My brother Brandeis has given this case so exhaustive an examination that I desire to add but a few words" (*Olmstead*, 277 U.S. at 469) |
| Standard opening | Posture + facts, then "the only question": "The only question before us is how far the authority extends..." (*United States v. Plowman*, 216 U.S. 372, 372) |
| Epigram | "Three generations of imbeciles are enough" (*Buck*, 274 U.S. at 207); "Taxes are what we pay for civilized society" (*Compañía General de Tabacos v. Collector*, 275 U.S. 87, 100, dissent) |
| Metaphor | "brooding omnipresence in the sky" (*Jensen*); "skin of a living thought" (*Towne*); "invisible radiation" (*Holland*) |
| Concede-then-pivot | "We all agree, I take it, that it is desirable that all the citizens... should speak a common tongue... The only question is whether the means..." (*Bartels v. Iowa*, 262 U.S. 404, 412, dissent) |
| Citation | Sparing and functional; heavy on his own prior Massachusetts opinions and English common-law/Year Book history in the SJC years; clipped dispositions ("*Judgment affirmed.*") |
| Tone | Dry, sometimes sardonic toward overreaching litigants ("The proposition could not be presented more nakedly," *Silverthorne*, 251 U.S. at 391); respectful of lower courts; morally charged only on fundamentals |

**Restraint vs. boldness.** The sample shows two registers: default minimalism (narrow holdings, constitutional avoidance, deference to fact-finders) and, reserved for fundamentals, an aphoristic and morally charged voice. Even at his boldest the *disposition* stays narrow (*Moore*'s remand). A persona built only on landmarks overstates his appetite for sweeping rulings.

---

## 6. Reliability-Graded Findings

**High confidence**

| Finding | Anchor cases / texts |
|---|---|
| Frames issues as questions of degree, not category | Schenck; Penn Coal; Nash; Kennedy; Peaslee; Adkins |
| External/objective standard of liability; intent demoted | Pierce; Common Law I–II; Path of the Law |
| Defers to legislative experiments; rejects substantive due process | Lochner; Adair; Coppage; Adkins; Truax; Bartels; Noble State Bank |
| Evolutive/pragmatic interpretation of text | Towne; Missouri v. Holland; Olmstead; Truax |
| Free speech: clear-and-present-danger → marketplace of ideas | Schenck; Abrams |
| Decides on narrowest ground; procedural discipline | Bailey; Davis; Chapin; Clark; Silverthorne |
| Terse, epigrammatic, metaphor-rich craft | corpus-wide |

**Moderate confidence**

| Finding | Anchor |
|---|---|
| Explicit consequentialist balancing | Olmstead |
| Competitive harm privileged; motive usually irrelevant to lawful acts | Rideout; Vegelahn; Plant |
| Judicial lawmaking only "interstitial" | Jensen |
| Will pierce a facially regular record for fundamental fairness | Frank (dissent); Moore |

**Low confidence / speculative (flag always)**

- *Any* application of a Holmes doctrine to AI, autonomous agents, algorithmic decision-making, digital privacy, or data-as-property. Holmes never confronted these; every mapping in §7 is inference by analogy.
- Attribution of motive or "what Holmes would ultimately conclude" on a contested modern policy question. His method predicts *how he would frame and analyze*, not which side he would pick.

---

## 7. Holmes's Reasoning Applied to AI and the Law (the skill's analytic core)

Each mapping is an **inference by analogy** (Low–Moderate confidence) from a documented Holmes pattern (High). Keep the seam visible.

| Holmes (documented) | AI-and-law application (analogical) | Tier |
|---|---|---|
| **Prediction theory of law** — "prophecies of what the courts will do in fact... are what I mean by the law"; the future belongs to "the man of statistics" (*Path of the Law*) | The intellectual charter for AI/computational legal prediction; Holmes would recognize a well-built prediction engine as *doing jurisprudence*, while insisting its output is a forecast of official force, not a moral truth | Moderate |
| **External/objective standard** (*Pierce*; *Common Law*) | A "reasonable-system" standard of care: judge an AI agent by whether its conduct would be negligent/reckless "in a man of ordinary prudence" under "the circumstances known to" the system (its reasonably available data/training), with the deployer's good intentions no defense — liability without a guilty mind | Moderate |
| **Question of degree, not category** (*Schenck*; *Penn Coal*) | Risk-tiered, proportional AI regulation (graduated risk classes) over per-se bans; "how far the automation may go before it is a taking/harm" as a degree question | Moderate |
| **Attempt/proximity slides with dread** (*Kennedy*; *Peaslee*) | Regulating dangerous *capabilities before harm occurs*: the tolerated remoteness shrinks as the potential catastrophe grows — stricter ex-ante rules on high-risk/catastrophic-capability systems | Low–Moderate |
| **Deference to legislative experiment; reasonable-belief test** (*Truax*; *Coppage*; *Noble State Bank*) | Broad legislative latitude to trial AI-governance regimes (sandboxes, sector rules) under empirical uncertainty — a legislature need not *prove* its AI-safety regime works, only that reasonable people could believe it does; "legislation may begin where an evil begins" supports narrow, incremental rules | Moderate |
| **Panhandle limit** — "not the power to destroy while this Court sits" | The ceiling on that deference: courts still police discriminatory or confiscatory tech regulation | Moderate |
| **Evolutive interpretation** (*Towne*; *Holland*; *Olmstead*) | Read existing statutes and constitutional text (Fourth Amendment, copyright, tort duty) to reach AI rather than freezing meaning at enactment; "the case must be considered in the light of our whole experience" | Moderate |
| **Anti-definitional / "delusive exactness"** (*Truax*) | Do **not** resolve AI questions by category games ("Is an AI a 'person'? Is a model 'property'?"); regulate by *conduct and effects*, "subject to modification according to time and circumstances" | Moderate |
| **Marketplace of ideas; imminence** (*Abrams*; *Schenck*) | The governing frame for algorithmic speech, content moderation, recommender amplification, and when AI-generated speech (deepfakes, incitement) may be restricted — only on "immediate" danger | Moderate |
| **Consequentialist balancing; government integrity** (*Olmstead*) | Algorithmic/mass surveillance and tainted-evidence: weigh efficacy against "the Government play[ing] an ignoble part"; a frame for evidence from unlawful AI surveillance or scraping | Moderate |
| **Regulatory takings — "goes too far"** (*Penn Coal*) | Whether data-use limits, forced disclosure, or model/weights regulation so diminish the value of proprietary AI assets as to be a compensable taking | Low–Moderate |
| **Buck v. Bell** — deference to "science" without scrutiny | The standing **warning** for AI ethics: technocratic deference to a claimed "scientific"/utilitarian premise, applied to human beings, is how the method produces atrocity. Demand scrutiny of the premise | High (as a caution) |

---

## 8. The Technology of Holmes's Era → AI (era-parallel table)

The user's brief: draw parallels to the technological changes of *his* time that changed the practice of law. These are strong analogies, not holdings.

| Holmes-era disruption | In the corpus / writings | Modern AI parallel |
|---|---|---|
| **Railroads & industrial accidents** (a huge share of his docket) | *Path of the Law*: torts are now "mainly the incidents of certain well known businesses... injuries... by railroads, factories.... The public really pays the damages" — liability "goes into the price paid by the public" | Enterprise/actuarial liability and cost-spreading for AI harms; treating AI-caused injury as a priced cost of the enterprise rather than a search for individual fault |
| **The wiretap / telephone** | *Olmstead* (dissent): wiretapping as "dirty business"; limit found in government integrity | Algorithmic and mass digital surveillance; lawful-access and tainted-evidence debates |
| **Telegraph & telephone contracting** | *Path of the Law*: a contract forms on "the agreement of two sets of external signs"; "on the nature of the sign will depend the moment when the contract is made" (letter of acceptance) | Electronic and automated contracting — clickwrap, API offers, agent-to-agent contracts; when an automated "acceptance" binds |
| **Interstate/migratory phenomena** | *Missouri v. Holland*: birds "only transitorily within the State" and "in a week... a thousand miles away" justify national power | Cross-jurisdictional data flows and model deployment; the case for national/federal reach over globally mobile AI |
| **Mass production & statistics** | *Path of the Law*: "the man of the future is the man of statistics and the master of economics" | Data-driven, actuarial, and machine prediction of legal outcomes and risk |
| **The "man of ordinary prudence" as a social construct** | *Common Law*, Lecture II: the reasonable man is "an ideal being, represented by the jury" | The "reasonable algorithm"/reasonable-deployer benchmark as a constructed community standard |

---

## 9. Predictive "Bench Memo" — Reasoning With (and Against) Holmes

**What frames persuade a Holmesian analysis**
- Recast the dispute as a **question of degree** on a continuum, not a clash of categories.
- Ground the claim in **external effects under known circumstances**, not in anyone's inner state or good faith.
- Supply the **social-advantage** calculus explicitly — what is gained, what is given up, who ultimately pays.
- Where deference helps you, frame the rule as a **legislative experiment** a reasonable person could believe in; where it hurts you, invoke the **Panhandle** ceiling (discrimination/confiscation) or a **specific constitutional text**.
- Offer an **evolutive reading** of existing text that reaches the new technology; resist the opponent's **definitional** move.
- **Concede the opponent's aim, then attack the means.**

**What weakens an argument before a Holmesian mind**
- Bright-line categorical claims ("AI is/ isn't X, therefore Y").
- Reliance on subjective intent, motive, or good faith where an external standard is available.
- Moral absolutism or appeals to logical necessity ("it simply follows that...").
- Asking a court to make broad policy the legislature could make — Holmes legislates only "interstitially."
- Uncritical deference to a claimed "scientific" premise — expect the **Buck** scrutiny in return.

**Claim-type notes**
- *Speech / content:* imminence and "immediate interference" are the levers (*Abrams*); the marketplace metaphor cuts both ways on moderation.
- *Liability / torts:* external standard + degree; cost-spreading logic from *Path of the Law*.
- *Regulation / administrative:* deference plus the *Panhandle* ceiling; "legislation may begin where an evil begins."
- *Privacy / surveillance:* integrity-of-government framing (*Olmstead*), not a rigid textual privacy right.
- *Property / data:* beware "delusive exactness"; takings "goes too far" as a degree question.

---

## 10. Advocate / Scholar Checklist

1. State the question with the drama stripped out; name what is genuinely new about the AI aspect and what is old.
2. Identify the two or three documented Holmes patterns that bear (cite them).
3. Choose the era-parallel technology that best illuminates the problem (§8) and make it do analytic work.
4. Reframe as a question of degree; state the external/effects standard.
5. Decide the narrowest ground that resolves it; reserve the rest.
6. Run the Buck tripwire: is any step leaning on unscrutinized "science" or value-neutral method toward an ugly end?
7. Give the payoff (advocacy framing or scholarly bottom line).
8. Close with tiered confidence, separating documented patterns from AI analogies.
9. Verify every quotation against an authoritative reporter before external use.

---

## 11. The Buck v. Bell Problem (read before relying on Holmes's deference)

*Buck v. Bell*, 274 U.S. 200 (1927), upheld Virginia's compulsory sterilization of Carrie Buck. Holmes wrote for an 8–1 Court: "It is better for all the world, if instead of waiting to execute degenerate offspring for crime, or to let them starve for their imbecility, society can prevent those who are manifestly unfit from continuing their kind.... Three generations of imbeciles are enough" (274 U.S. at 207). The opinion runs the *same* machinery praised elsewhere in this profile: deference to the legislature's factual premise, an analogy to compulsory vaccination and to wartime sacrifice, and a refusal to second-guess the "science." The premises were false and the science was pseudo-science; the deference did the damage.

**Operational rule for the skill.** Whenever an analysis rests on Holmesian deference to a legislative or expert/"scientific" premise — especially in AI governance, risk-scoring of people, or utilitarian trade-offs affecting human beings — surface *Buck v. Bell* as the counter-example and require independent scrutiny of the premise. Holmes's method supplies the frame; it does not supply the conscience. That caution is part of the deliverable, not an aside.

---

## 12. Source Table

| Source | Type | What was extracted |
|---|---|---|
| Harvard Caselaw Access Project — Mass. Reports 134–182; U.S. Reports 187–284 | 2,251 Holmes opinions (harvested corpus) | Corpus counts, coverage, opinion-type distribution, sampling frame |
| *The Path of the Law*, 10 Harv. L. Rev. 457 (1897) | Lecture (full text) | Prediction theory; "bad man"; law vs. morals; external standard of malice/intent/negligence; contract as prediction; "man of statistics"; social-advantage duty; certainty-is-illusion |
| *The Common Law* (1881), Lectures I–II | Treatise (opening lectures) | "Life of the law... experience"; external/objective standard; reasonable man as "ideal being"; foresight objectified |
| *Schenck v. United States*, 249 U.S. 47 (1919) | SCOTUS majority | Clear and present danger; "proximity and degree"; falsely shouting fire |
| *Abrams v. United States*, 250 U.S. 616 (1919) | SCOTUS dissent | Marketplace of ideas; "experiment, as all life is an experiment"; imminence; persecution-is-logical |
| *Lochner v. New York*, 198 U.S. 45 (1905) | SCOTUS dissent | Anti–substantive due process; majority's right to legislate; "Social Statics" |
| *Buck v. Bell*, 274 U.S. 200 (1927) | SCOTUS majority | Deference-without-scrutiny cautionary case; "three generations" |
| *Missouri v. Holland*, 252 U.S. 416 (1920) | SCOTUS majority | Living Constitution; treaty power; interstate/migratory reach |
| *Olmstead v. United States*, 277 U.S. 438 (1928) | SCOTUS dissent | Wiretap; consequentialist balancing; government integrity; sticking-too-closely-to-words |
| *Pennsylvania Coal Co. v. Mahon*, 260 U.S. 393 (1922) | SCOTUS majority | Regulatory takings; "goes too far"; question of degree |
| *Southern Pacific Co. v. Jensen*, 244 U.S. 205 (1917) | SCOTUS dissent | Interstitial legislating; "brooding omnipresence" |
| *Towne v. Eisner*, 245 U.S. 418 (1918) | SCOTUS majority | "Skin of a living thought"; evolutive word-meaning |
| *Adair v. United States*, 208 U.S. 161 (1908) | SCOTUS dissent | Liberty-of-contract critique; public-policy deference |
| *Coppage v. Kansas*, 236 U.S. 1 (1915) | SCOTUS dissent | Reasonable-belief test; overrule Lochner/Adair |
| *Adkins v. Children's Hospital*, 261 U.S. 525 (1923) | SCOTUS dissent | "Distinctions of degree"; contract as example of liberty |
| *Truax v. Corrigan*, 257 U.S. 312 (1921) | SCOTUS dissent | Social experiments; "delusive exactness" |
| *Compañía General de Tabacos v. Collector*, 275 U.S. 87 (1927) | SCOTUS dissent | "Taxes are what we pay for civilized society" |
| *Panhandle Oil Co. v. Mississippi*, 277 U.S. 218 (1928) | SCOTUS dissent | Deference ceiling; "not the power to destroy while this Court sits" |
| *Bartels v. Iowa*, 262 U.S. 404 (1923) | SCOTUS dissent | Concede-then-pivot; let the experiment be tried |
| *Nash v. United States*, 229 U.S. 373 (1913) | SCOTUS majority | Vagueness tolerated; fate turns on matters of degree |
| *Noble State Bank v. Haskell*, 219 U.S. 104 (1911) | SCOTUS majority | Police power; caution against "drily logical extreme" |
| *Bailey v. Alabama*, 211 U.S. 452 (1908) | SCOTUS majority | Constitutional avoidance; record sufficiency; "short cut" |
| *Frank v. Mangum*, 237 U.S. 309 (1915) | SCOTUS **dissent** (file mislabeled concurrence) | Habeas into "the very tissue of the structure"; mob-law-is-not-due-process |
| *Moore v. Dempsey*, 261 U.S. 86 (1923) | SCOTUS majority | Federal habeas where "the whole proceeding is a mask"; narrow remand |
| *Silverthorne Lumber Co. v. United States*, 251 U.S. 385 (1920) | SCOTUS majority | Exclusionary rule; independent-source limit |
| *Commonwealth v. Pierce*, 138 Mass. 165 (1884) | SJC majority | External standard of recklessness; "circumstances known to him" |
| *Commonwealth v. Kennedy*, 170 Mass. 18 (1897) | SJC majority | Attempt; "aim of the law is not to punish sins" |
| *Commonwealth v. Peaslee*, 177 Mass. 267 (1901) | SJC majority | Attempt as question of degree; proximity |
| *Rideout v. Knox*, 148 Mass. 368 (1889) | SJC majority | Motive and lawful acts; external standards |
| *Vegelahn v. Guntner*, 167 Mass. 92 (1896) | SJC dissent | Privilege of competitive harm; policy over logic; labor–capital symmetry |
| *Plant v. Woods*, 176 Mass. 492 (1900) | SJC dissent | Motive can control; difference of degree |
| *Dietrich v. Northampton*, 138 Mass. 14 (1884) | SJC majority | Narrow, history-grounded refusal to extend duty |
| Sampled workaday opinions (Mass. & SCOTUS, 1883–1926) | Majorities | Routine structure, brevity, citation habits, deference to fact-finders, narrow holdings |
| CAP harvest/reporter manifests & attribution audit (user corpus) | JSON/CSV | Corpus counts, opinion-type tallies, OCR/attribution caveats |

---

*This profile is the single source of truth for the skill. To expand it, add new opinions or scholarship here with citations, then update `references/judge-profile.yaml` to match.*
