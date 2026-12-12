# LawScape · Law Library and ethics packs

**Expansion plan · December 12, 2026** · [Source map](sources.md) · [60 case briefs](pack-briefs.md) · [Current game](../../docs/JURISDICTIONS.md)

**Release update · 0.16.0.** All four collections and 60 cases are available in
the Library and as explicitly ungraded BarMail assignments. Each pack opens
with the five proposed exercises. The keys have not received local practitioner
review. The scored pool stays at 286. The milestones below preserve the
original proposal and its review targets.

**Start with Idaho and Nebraska.** Idaho gives players a concrete problem about a client asking for a file. Nebraska adds a conflict involving a part-time county attorney and tests whether the Library can handle local numbering. Follow with Maine and Hawaiʻi. Of the nine states marked complete in the [creator catalogue][creator], these four lack a LawScape pack. Each still needs source checks.

The first useful release is a better catalogue. Make the Library useful to someone researching a jurisdiction even if Linda has no cases to assign there yet.

## What changes for players

| Milestone | Searchable rule collections | States with scored packs | Scored questions, all packs |
| --- | ---: | ---: | ---: |
| Today and after the catalogue refresh | 11 | 8 | 286 |
| Idaho and Nebraska shelves and five practice cases each | 13 | 8 | 286 |
| Both 15-case packs approved for BarMail | 13 | 10 | 316 |
| Maine and Hawaiʻi shelves and five practice cases each | 15 | 10 | 316 |
| All four packs approved for BarMail | 15 | 12 | 346 |

These are cumulative targets assuming the existing catalogue stays available. Each state can move independently. The current 11 collections cover nine states, including the limited Arizona index, plus the FLSC Model Code and SRA Standards. Two study indexes sit outside that count. The five practice cases become part of each 15, so repeating them in the Library adds no extra questions.

### One visit to the Library

1. **U.S. sources.** Search for Idaho. See what is on the local shelf, when it was checked, any gaps, and whether a pack is in practice or available from Linda. A guide can still point to the publisher when no text is stored.
2. **Rules.** Find `1.16A(c)(6)` or search for “client files.” Open the full provision with exceptions, edition and publisher. Select **Try a case** to see a fictional request for an unsigned draft. Change one fact, whether the drafting work was paid for, and reconsider the reply. See [Idaho’s publication, pp. 34–36](https://isb.idaho.gov/wp-content/uploads/IRPC-acc.pdf#page=34).
3. **Case study.** Extend the California and New York wrong-attachment exercise with a new scenario. Pick two of the new states and play the same mistaken delivery in both. After each choice, compare the fact that matters, the local text and the questions left to other law. Allow identical outcomes. Keep these sessions free of rewards, penalties and saved progress.
4. **World.** Find a profession and legal system, then the relevant publication, available local material and practice cases. Keep the 40 research guides separate from downloaded rulebooks. Once a pack graduates, offer directions to Linda. Reading a book never changes an assignment.

The public room stays free. The office Treatise Shelf remains an upgrade. A missed BarMail case should reopen the exact rule from the study list and carry the same citation into its export.

## Delivery order

| Work | Owner role | Done when |
| --- | --- | --- |
| 1 · Refresh the catalogue | Content editor + engineer | All 56 U.S. records point to the pinned revision, with 9 complete, 42 partial and 5 stubs. All 40 World guides have distinct codes and scope. No new scored mail. |
| 2 · Prove one complete path | Engineer + Idaho reviewer | An Idaho shelf builds alone. Five reviewed practice drafts can be tried in the Library. The first and second attempts leave the save unchanged. No draft can be scored by either client or server. |
| 3 · Reach ten states | Authors + local reviewers | Nebraska section searches work. Each state passes the checks below and releases its 15 emails independently. Players can choose either through Linda, BarMail or the Journal. |
| 4 · Reach twelve states | Authors + local reviewers | Maine and Hawaiʻi pass the same process, including their [specific exclusions](sources.md#four-new-collections). The comparison exercise can draw on all approved variants. |
| 5 · Expand internationally | Local contributors + reviewer for the relevant profession | The existing Canada and England & Wales cases have a source and role audit. Singapore has one worked comparison, then five ungraded cases if the governing publications are verified. These add zero to the table above. |

**In parallel**, recheck California and New York, seek independent local review of the six other playable state packs and the Canadian key, and preserve the [published review disclosures](../../docs/JURISDICTIONS.md). Review the SQE-style exercises by role. No reviewer is assigned by this proposal. Move a ready state forward if another lacks a reviewer or source.

## From a source to a scored reply

1. **Record the source.** Follow the [creator workflow][skill] and [source map](sources.md). Log the actual authority, official URL, scope, profession, forum, language, relevant dates, edition, amendments, permitted use, digest and unresolved gaps. Distinguish a retrieval date from an effective date. Keep originals outside the public package.
2. **Check the shelf.** Reconcile headings against the publisher, compare confidentiality, current-client conflicts and safekeeping, then check every provision used in a case. Record unavailable text. Preserve local labels, reserved numbers and amendment notes. Separate adopted rules, comments, opinions and teaching notes. Link out only as permitted when text cannot be reproduced.
3. **Write five pilots.** Use the [case briefs](pack-briefs.md) and [BarMail format](../../content/README.md). Give each a stable ID, original facts, one defensible reply, two credible alternatives, reasons for both errors, a decisive fact, exceptions, a pinpoint and a source revision. Use synthetic facts and original wording throughout.
4. **Play and revise.** Have a local reviewer check the pilots before public practice. Ask testers to find the rule and explain which fact changes the result. Rewrite ambiguous choices. Expand to five foundation, seven practice and three advanced emails. Have a named local practitioner record their independent decision on every key and alternative, review date, scope and version. I propose holding new packs out of scoring until this review passes.
5. **Maintain.** Recheck quarterly and on amendment notices. Map each change to affected cases by provision and edition. Pause disputed items in both modes, retain attempts and study history, and show the reason. Reapprove before returning them to rotation. If a build breaks, restore the last working package with affected scoring still disabled.

## Engineering checklist

- [ ] **Catalogue.** Generate [the game atlas](../../js/data/ethics-atlas.js) from a reviewed, pinned inventory. Derive totals in [the Library](../../js/ui/campus.js). Keep publisher overrides and unconfirmed flags. Leave the historic [Mars tour builder](../mars/build.mjs) on its own pin. Never fetch GitHub or execute a skill during play.
- [ ] **Independent releases.** [The U.S. question builder](../../scripts/build-us-questions.mjs) currently requires a question file for every entry in [sources.json](../../content/references/us/sources.json) and hardcodes pending review. Add a separate pack manifest with stage, source revision and review record. Keep existing playable packs and their actual review status. Compile pilots only for the reading room. Once approved, reuse their IDs and let the Library reference the released cases without scoring a second attempt there.
- [ ] **Citations.** Change [shelf parsing](../../scripts/build-rule-library.mjs), question validation and [search and answer links](../../js/data/collections.js) together. Store a local identifier, display citation and ordered subsection path. Test `§ 3-501.7(c)(5)(i)`, `1.16A(c)(6)`, `1.17A(b)(1)(B)`, `7.2-A` and existing `1.15A(h)(5)`. Resolve nested markers within their parent. Reject missing, reserved, superseded or advisory-only support for a scored duty.
- [ ] **Play.** Use [pack metadata](../../js/data/practice-packs.js) for group, counts and review labels. Replace the fixed Canada/SQE grouping and automatic “review pending” for any shelf in [the interface](../../js/main.js). Exercise [inbox rotation](../../js/data/mail.js), saved assignments, [study links](../../js/study-list.js) and server grading. Preserve the three opening MPRE cases and immediate opt-out.
- [ ] **Package.** Add approved files to [the site list](../../scripts/site-files.mjs). Keep draft keys, raw downloads, private reviewer records and skill packages out. Update the [player catalogue](../../docs/JURISDICTIONS.md), source notes, README and guides from shipped counts. Measure bundle growth and offline startup before each wave. Keep rulebooks out of the Worker’s grading imports.

### Release checks

Run `npm run build`, `npm test`, `npm run release:check` and `npm run online:check`. Run `npm run online:smoke` against the local test firm. Test desktop, phone and offline solo play. Confirm an old save retains its seen IDs, gold and Ethics. Try an unapproved ID against the grading path and verify rejection. Confirm a newly approved case pays once and links to its own rule.

Update [the 261-case non-Canada assertion](../../tests/game-data.test.mjs) separately from [the 286-case combined assertions](../../tests/jurisdiction-packs.test.mjs). Replace the fixed 12-turn rotation window with a check across the eligible packs. Keep the legacy content digest, cross-pack isolation and full no-repeat playthrough. Test a missing source and a paused case alongside the happy path.

[creator]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/example-skills/README.md
[skill]: https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/04325aad6f991c786090f092d60a85e322c7882d/SKILL.md
