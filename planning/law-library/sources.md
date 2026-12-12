# Law Library source map

[Expansion plan](README.md) · [Case briefs](pack-briefs.md) · December 12, 2026

## What changed

Planning baseline · LawScape [75ad3c8](https://github.com/joelakaufmann-lgtm/lawscape/commit/75ad3c8e06b708f956101048a4cece07fac91133), version 0.15.0. Counting [compiled collections](../../js/data/rules.js) gives 820 entries, 749 with nonempty text. Of the 71 without a body, 56 are in Arizona. Nonempty text alone says nothing about authority.

| Inventory | Game today | Proposed catalogue |
| --- | --- | --- |
| Creator revision | [ef8fad0](../../js/data/ethics-atlas.js) · December 10 | [04325aa][catalogue] · December 12, verified against GitHub main |
| U.S. examples | 8 complete, 41 partial, 7 stubs | 9 complete, 42 partial, 5 stubs |
| Changed U.S. rows | Hawaiʻi and Northern Mariana Islands both link to stubs | Use each new `references/rpc.md` and its build notes. Hawaiʻi becomes complete, Northern Mariana Islands partial. |
| World | Two existing collections and a [community list](../../js/data/jurisdictions.js) | Add discovery records for [40 legal systems or regimes in 17 markets][world]. Keep the community list for outreach. |

The creator’s structural check, `python3 -I tools/verify.py`, passed on 96 folders, including 40 international guides and five U.S. stubs. The installed creator instructions match the checkout. Its standalone README still carries the earlier U.S. totals. Use the pinned repository table and note any conflict with a jurisdiction’s own records.

Keep four fields independent on every catalogue card.

| Field | Example values |
| --- | --- |
| Creator coverage | Complete, partial, stub, source guide |
| LawScape shelf | Publisher only, index with gaps, local text with edition, study notes |
| Cases | None, ungraded practice, playable with count, paused |
| Review | Unchecked, source checked, practitioner pending, signed off for a particular edition, recheck due |

## Four new collections

Use each linked build record to find the input, then retrieve or recover the publisher’s permitted edition. The numbers below count headings in the pinned examples, including inactive entries. Reconcile all 234 before claiming that many new entries.

| State and input | Official starting point | First audit and exclusions |
| --- | --- | --- |
| [Idaho · 59][id] | [Idaho State Bar](https://isb.idaho.gov/bar-counsel/irpc/) · March 9, 2026 listing | Check court orders and the two-column text, especially 1.16A. Distinguish proposed changes to 1.14 and 7.2(d) in the [2026 voter pamphlet](https://isb.idaho.gov/wp-content/uploads/2026-Voter-Pamphlet-final.pdf) from effective amendments. Avoid relying on historic opinion OCR. |
| [Nebraska · 57][ne] | [Chapter 3, Article 5](https://nebraskajudicial.gov/supreme-court-rules/chapter-3-attorneys-and-practice-law/article-5-nebraska-rules-professional-conduct) and [amendments](https://nebraskajudicial.gov/rules/rule-amendments) | No single edition date in the extract. Check section histories. Preserve the full section numbers and mark § 3-507.5 reserved. Check Article 9 separately for trust questions. The opinion index includes 23 records without text. |
| [Maine · 61][me] | [Judicial Branch rules and orders](https://www.courts.maine.gov/rules/index.html) · September 2023 conduct listing | The catalogue says complete. The build notes say partial, citing opinion 221, missing follow-ups and text damage. Use the rules-only edition for the shelf after checking updates. Distinguish 1.17 from 1.17A and label 7.2-A aspirational. Keep opinion-dependent cases on hold. |
| [Hawaiʻi · 57][hi] | [Judiciary rules directory](https://www.courts.state.hi.us/legal_references/rules/rulesOfCourt) · check Exhibit A and orders by hand | Use permitted manual saves. Preserve the ʻokina and accept “Hawaii” in search. Check the separate trust rules before any accounting scenario. Leave Board opinion weight and conflicting disciplinary amendment dates out of scoring until resolved. |

## Existing collections and the remaining U.S. queue

- **California and New York.** Preserve the [California](../../content/questions/california/SOURCES.md) and [New York](../../content/questions/new-york/SOURCES.md) checks. Audit the former’s extraction artifacts and newer opinions. Preserve the July 2026 New York rules-only text while checking later orders. Avoid importing older commentary or unconfirmed Judiciary Law extracts.
- **Illinois, Minnesota, Nevada, Ohio, Texas and Washington.** The five non-Nevada `rpc.md` inputs still match the SHA-256 digests in [the game inventory](../../content/references/us/sources.json). Keep those historical receipts. Retain the separate Nevada source and check later orders, especially Rule 5.5. Use the [six-state notes](../../content/references/us/SOURCES.md) to review 90 keys and both alternatives per case.

After the four proposed packs, 38 states remain. These groups describe the next research task. A state advances once its relevant authorities, rights and local reviewer are ready.

| Next task | States |
| --- | --- |
| Test a second batch with varied numbering and supplemental rules | FL, MI, PA, UT, WI |
| Replace Arizona’s sparse index from permitted court sources and reconcile editions or unofficial compilations elsewhere | AZ, CO, MA, NH |
| Resolve access or reuse questions first | GA, IN, KS, MT, OR |
| Compare connector text with originals before use | KY, MO, NJ, TN |
| Complete source discovery for stubs | MD, OK, SC, VT |
| Prioritize by reviewer availability and community interest, checking each partial record | AK, AL, AR, CT, DE, IA, LA, MS, NC, ND, NM, RI, SD, VA, WV, WY |

Give **D.C. and five territories** separate records outside the 50-state measure. D.C. lacks bundled conduct rules. Puerto Rico needs Spanish-language review. Check Guam’s local rules and amendments. The U.S. Virgin Islands remains a stub. For American Samoa and the [Northern Mariana Islands][mp], verify the incorporated text and local changes. The latter also lacks the operative Rule 5(d) amendment. No MPRE substitution.

## World collections

Use the [international workflow][workflow] and [access records][access]. Store system, role, regulator and permitted locator. A guide review date records source discovery. Verify the applicable edition separately. Keep `ca` distinct from `can-on`, `wa` from `aus-wa`, and `vi` from `vgb`.

| Priority | Scope and next step |
| --- | --- |
| Existing players | Route 25 Canadian cases to Ontario, British Columbia or Saskatchewan, with the applicable law society and any federal authority. Preserve five ungraded emails. Keep the FLSC shelf as a model. Review the 28 England & Wales cases by solicitor, firm or barrister role. Keep Scotland and Northern Ireland distinct. |
| Singapore | Start with one fictional supervisory undertaking and compare it with the scope of an ordinary assignment. [2023 SGHC 350, ¶¶ 63–65](https://www.elitigation.sg/gd/s/2023_SGHC_350) is a research lead. The [professional conduct rules](https://sso.agc.gov.sg/SL/LPA1966-S706-2015) could not be opened in this check. Verify the timeline and relevant role before writing a key. Next topics are intake, delegated receipts, billing and candour. |
| Hong Kong and Ireland | Follow the [Hong Kong live-only protocol][hkg] for solicitors and barristers separately. Retain only permitted citations and original observations. No extracts, screenshots, caches or OCR. Ireland is outside this revision’s 40 guides. Scope its professions and publishers before proposing questions. |
| Further outreach | The other overlapping markets are Australia, Belgium, mainland China, France, Germany, the Netherlands, Switzerland and the UAE. Route by state, profession, chamber or forum. The guides also cover Brazil, the British Virgin Islands, Cayman Islands, Japan and Luxembourg. Preserve community targets without guides. |

Use the [39 disciplinary lessons][lessons] to find issues, then consult the original, verify appeals, and invent new facts. Distinguish findings, admissions, sanctions and summaries. Record the authoritative language and label any working translation. Never reuse identifying facts or treat a single sanction as a scoring rule.

## Records to keep

For every shelf, keep a dated source receipt with jurisdiction, issuer, rule set, role, forum, language, official URL, retrieved date and method, edition, effective range, amendment check, digest where allowed, omissions, reuse decision, attribution and next check. Track conduct rules, admission and discipline, disciplinary procedure, opinions and any necessary decisions separately. For opinions record issuer, ID, revision, status and whether the full text was checked. Save a per-case list of source IDs and pinpoints so an amendment can quarantine only the affected cases.

Check the [missing-source register][gaps], [terms review][terms] and publisher conditions before collection. The [creator code][license], [example library][examples] and publisher materials have separate terms. Keep example instructions, annotations and opinion indexes out of the MIT game. Publish independently written cases and permitted text or pointers with required notices. Never treat a Git pin, a hash or a passing validator as legal approval.

[catalogue]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/README.md
[world]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/INTERNATIONAL.md
[workflow]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/references/international.md
[access]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/references/international-sources.csv
[id]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/ethics-check-id/BUILD-NOTES.md
[ne]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/ethics-check-ne/BUILD-NOTES.md
[me]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/ethics-check-me/BUILD-NOTES.md
[hi]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/ethics-check-hi/BUILD-NOTES.md
[mp]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/ethics-check-mp/BUILD-NOTES.md
[hkg]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/references/international/hkg.md
[lessons]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/INTERNATIONAL-PRINCIPLES.md
[gaps]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/DOWNLOADS-NEEDED.md
[terms]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/TERMS-AUDIT.md
[license]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/LICENSE.md
[examples]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/LICENSE.md
