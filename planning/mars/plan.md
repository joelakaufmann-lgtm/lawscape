# LawScape on Mars

**Astra · Visual and curriculum proposal · December 11, 2026 · Based on LawScape 0.13.1**

**Implementation update.** [Open the playable Mars campus](../../index.html) and select **All zones** to browse all 18 rooms and outdoor locations. See the [game art](art/world-prompts.md) and [player guide](../../docs/PLAYING.md). The proposal below records the original design and the remaining curriculum work.

[Open the offline tour](LawScape-Astra.html) · [Browse the artwork and prompts](art/README.md) · [Project roadmap](../../ROADMAP.md)

**Build one trip first.** A rocket clears Earth. Through the glass of a Martian dome, the player recognizes the Supreme Court and Holmes Lake. A green light marks LegalQuants headquarters. A row of brass reading lamps marks the Law Library. At the first desk, a partner has forwarded a privileged strategy memo that opposing counsel sent by mistake. The player has to make a call.

The same problem waits at a second desk in a different jurisdiction. That is the reason to cross the room.

![Juris Avenue beneath glass with the courthouse, formal gardens, dark tower and library visible from the approach](art/avenue.png)

The [original Astra plan](../astra-plan-for-lawscape.md) supplies the apprenticeship and the isometric controls. This proposal moves the [lunar setting](../juris-avenue-expansion.md) to Mars. The five images show desired atmosphere, materials and composition. The interactive tour demonstrates a few decisions and searches. The game still runs its existing world.

## 1. Launch from Earth

![The proposed home page with Launch to Mars and a white ferry climbing toward orbit](launch-preview.jpg)

Give the two existing entry points different jobs.

- **Home page** · Keep the rocket on the right, the LawScape wordmark in dark sky on the left, and one primary action, **Launch to Mars**. Below the fold, pair a real gameplay capture with the two-office case. Preserve the guide, current question counts and author credit. Clearly label concept imagery wherever it appears with gameplay.
- **Game title** · The rocket’s bright horizon becomes the arc of the dome. Keep **Create an Attorney Offline**, **Continue Your Practice** for a returning player, and **Play online · invite only** where enabled. Continue loads the exact saved room. New players can skip straight to the firm.
- **First visit** · On launch, light the engines, cross the atmosphere and match the Earth arc to the glass roof. Aim for three seconds, with a visible Skip. Play the short musical cue only after a user gesture and respect mute. Reduced motion cuts directly to the destination. On phones, put the rocket above the title and keep controls clear of the plume.

**Ready when** a new attorney reaches the first assignment, a returning attorney resumes without watching the flight, and the title remains usable with art unavailable or sound disabled.

## 2. Make the dome visible from the sidewalk

Keep the 80 × 20 street, its two crossings, the existing road loop and the court plaza. The second dome and transit tube provide distant scale. Only the main dome needs playable space for this release.

| Camera distance | What the player sees | How to build it |
| --- | --- | --- |
| Full dome | The whole pressure ring casts a long shadow across rust-colored ground. Dust softens the farther ridges. | Keep the current fit-to-screen bounds. Cache a layered Martian horizon and triangular panels in world coordinates. |
| Walking | Green food beds and Holmes Lake sit on one side of the glass, barren ground on the other. A gold glint traces the ribs. | Draw rear ribs before buildings and actors. Fade front panes near signs, the walking target and the avatar. Let only the exterior dust move. |
| At a door | A brass light runs to the library threshold. HQ has a mint-lit canopy. The courts retain white stone. | Use distinct silhouettes, readable names and a ground marker at each entrance. Color alone never carries directions. |

Start with [the dome](../../js/engine/mars-dome.js), [renderer](../../js/engine/renderer.js) and [building art](../../js/world/buildings.js). Keep the existing projection and click targets. Change the lunar zoom tooltip and setting copy. Use the cinematic paintings for arrival and close views. Build the interactive scenery in layers so a lawyer can walk behind a column, sit down and still be seen.

**Ready when** the widest view fits both turns on a phone, a player can identify HQ and the library at street zoom, and walking, traffic and saved positions still work.

## 3. Give LQ HQ a single focal point

![The green LegalQuants globe glows over a black glass console in a copper-lined hall overlooking Mars](art/hq.png)

Keep the **LQ HQ** sign and street door at `(59, 5)`. Open the central aisle from the entrance to a circular, black-glass console. Move the workstations to the perimeter. Let the floating globe cast a faint green reflection across the polished floor. A low copper rail keeps the globe from obscuring the exit. The first action visible from the entrance is **Ask LQ-AI**.

Remove `lq_engineer_a` (Priya, Data Engineer), `lq_engineer_b` (Theo, Globe Developer) and the `lq_concierge` robot interaction from this room. Retire the Q.U.B.I.T. name and robot-specific prompt. Keep unrelated clients and witnesses with similar names and all other robots. Preserve the live globe and Discovery Terminal as separate interactions.

| A player asks | The desk should offer |
| --- | --- |
| What is LegalQuants? | A short description of lawyers building AI tools, with [the community site](https://www.legalquants.com/). |
| How do I get involved? | Point to the current admissions, assessment and residency information. Avoid promises about admission. |
| What can I build? | Explain [lq-ai](https://github.com/LegalQuants/lq-ai) and [lq-skills](https://github.com/LegalQuants/lq-skills), then open [LegalQuants on GitHub](https://github.com/LegalQuants). |
| Where are members? | Offer the [existing globe](../../js/ui/lq-globe.js) and explain the city search. |
| Can I ask about my case? | Redirect to the library’s educational materials. Do not accept a matter for advice or grading. |

**First release recommendation.** Use local, curated answers with suggested questions and a short free-text matcher. Keep both official links visible, including after an unknown question. The prototype labels the desk as scripted. A later connected version could retrieve approved public pages and cite them, decline unsupported answers and fall back to the same local guide. Keep questions out of room chat, account storage and scoring.

**Ready when** the empty workstations, globe and Ask LQ-AI are reachable, neither removed staff member appears, and an offline player can get answers without loading the live globe. Update the [existing HQ tests](../../tests/world-content.test.mjs) that currently require the robot, two seated staff and six desk terminals.

## 4. Open the Law Library

![A walnut long room with ladders, marble busts and green lamps merges into white book terraces around a glowing sphere](art/library.png)

From the lawn, show a broad glass façade with horizontal fins and a bright, round opening. Inside, the long oak bays, gallery, brass ladders and busts take their cue from **Trinity College Dublin’s Long Room**. Across the aisle, the continuous white shelves rise toward a luminous reading sphere inspired by **Tianjin Binhai Library**. The supplied spiral-stack image informs the galleries and stair. Repeat one detail from Earth at every reading station, a green lamp with a brass switch.

**Street placement.** Replace the four-tile decorative `bldg_deco4` frontage at `(40, 4)` between the steakhouse and Data Center. Center a recessed entrance at `(42, 5)`, returning to `(42, 6)`. The current shared walkability function and pathfinder reach those tiles in 39 and 38 steps from `(4, 6)`. Recheck with the new façade. Add a `law_library` room and Travel shortcut, leaving the other doors in place.

![A proposed isometric room with a clear route from the entrance to the four labeled study stations](room-preview.jpg)

| Station | Interaction | Result |
| --- | --- | --- |
| 01 · Oak stacks | Choose a jurisdiction and search by number, title or phrase. | Open the dated snapshot and publisher link. Mark missing text, OCR concerns and reserved entries explicitly. |
| 02 · Long table | Choose a BarMail exercise, respond, then open its cited paragraph. | Show authored feedback and the next jurisdiction. Return to the same file without losing a draft. |
| 03 · Brass globe | Look up a U.S. jurisdiction. | Distinguish the upstream example, local rule availability, dedicated question count and reviewer status. Offer the existing jurisdiction request form where work is pending. |
| 04 · Pearl reading room | Choose a country, legal system and professional role. | Read the relevant local collection or see what needs a contributor. Provide a ground-floor interaction for every upper-level destination. |

**Access proposal.** Anyone can read at the library for free. Keep the existing 250-gold Ethics Treatise Shelf as a convenience at the office and a prerequisite for Riley’s paid hints. Preserve purchased upgrades, balances and hint prices. Reading and replaying an example at the table never awards gold or costs Ethics. A scored assignment still goes through normal BarMail.

**First case.** Pair `ca_17_san_luis_obispo_wrong_attachment` and `ny_email_24_the_misdirected_albany_email` from [the current bank](../../js/data/state-questions.js). Let the player make each choice before the comparative debrief. The California prompt asks about the limit on reading once the mistake and privilege are apparent. The New York prompt asks about notice. Link directly to [California Rule 4.4, PDF p. 55](https://www.calbar.ca.gov/sites/default/files/portals/0/documents/rules/Rules-of-Professional-Conduct.pdf#page=55) and [New York Rule 4.4(b), PDF p. 188](https://www.nycourts.gov/ad3/agc/rules/07-01-2026-NYCRR-Part-1200.pdf#page=188). Keep the two fact patterns distinct. The debrief should ask what else needs checking before acting.

**Ready when** a player can walk in, use all four stations with keyboard or touch, find a rule, finish the two-office exercise and return to the street. Repeat with an old save and two connected players. Neither person should see the other’s search or answers.

## 5. Connect the ethics project to the shelves

Use [Ethics Check Skill Creator](https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator) as the authoring and source-discovery layer. The [December 10 examples](https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/ef8fad0468770588c89f1f0e60f0db4c9bbf1aa6/example-skills/README.md) identify 8 complete, 41 partial and 7 stub projects. Those are upstream file descriptions. Each legal source and answer needs its own review.

The tour’s [U.S. catalogue](atlas.json) points to that exact revision. Its six searchable collections come from [LawScape’s compiled rules](../../js/data/rules.js). There are **522 entries, 456 with local text**. Some entries are reserved or index-only. The work starts by reconciling those sources.

| Collection | Entries with text / total | First check |
| --- | ---: | --- |
| Nevada | 66 / 66 | The local authoring file and the example’s `references/nrpc.md` match byte for byte. Compare the dated text against the [Nevada publisher](https://www.leg.state.nv.us/Division/Legal/LawLibrary/CourtRules/RPC.html) and amendment orders. |
| Arizona | 3 / 59 | Keep the 56 missing bodies clearly marked. Confirm each [publisher link](https://www.azbar.org/for-legal-professionals/lawyer-regulation/resources/rules-of-professional-conduct/) before filling gaps. |
| California | 72 / 79 | The 2023 extract contains spacing and page-break artifacts, including in Rule 4.4. Re-extract and compare against [State Bar publications](https://www.calbar.ca.gov/legal-professionals/rules/rules-professional-conduct/current-rules-professional-conduct). |
| New York | 57 / 60 | Preserve the July 2026 LawScape source. Check [subsequent amendments](https://www.nycourts.gov/rules/amendments-joint-rules-departments-appellate-division) before changing it. An older upstream file must never silently overwrite it. |
| Canada | 159 / 159 | Label the [FLSC Model Code](https://flsc.ca/what-we-do/model-code-of-professional-conduct/) separately from provincial authority. |
| England & Wales | 99 / 99 | Keep the [SRA Principles and Codes](https://www.sra.org.uk/solicitors/standards-regulations/) distinct by addressee. |

### From source to exercise

1. **Inventory.** Pin the upstream commit and the exact file, including atypical names. Read the build notes, inspect the file and compare against the issuing court or regulator. A file named `rpc.md` can be a pointer, as in D.C. Record jurisdiction, issuing body, role, language, citation, publisher URL, effective date if known, retrieval date, content hash and gaps.
2. **Clear the text.** Keep the [base tool’s license](https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/ef8fad0468770588c89f1f0e60f0db4c9bbf1aa6/LICENSE.md), the [noncommercial example license](https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator/blob/ef8fad0468770588c89f1f0e60f0db4c9bbf1aa6/example-skills/LICENSE.md) and each publisher’s terms separate. Link out while rights or accuracy remain unresolved. Preserve required notices. Keep skill instructions and indexes outside the MIT game bundle.
3. **Publish a shelf.** Extend [the rule builder](../../scripts/build-rule-library.mjs) with a manifest of approved inputs and jurisdiction-specific parsers. Validate headings, duplicates, missing paragraphs, reserved numbers, encodings and links. Diff against the last approved version. Store the result locally for offline reading. Split future collections into optional downloads once the corpus outgrows the core offline game. Never run a skill or fetch GitHub on game startup.
4. **Author a pack.** Start with five synthetic problems on locally relevant duties. Give each a stable ID, facts, alternate choices, decisive fact, explanation, pinpoint citation, source revision and reviewer. A local practitioner checks the key and each alternative. Pilot without penalties. Expand toward 20 questions per state once learners can explain the choices. Only count reviewed, released packs toward the 50-state target.
5. **Maintain.** Record reviewer, review date and next check. Recheck quarterly and after known amendments. Flag dependent questions by citation and version. Pause affected scoring until reapproved, preserve prior attempts and roll back to the last approved release if a build fails. Surface a correction link beside the rule.

## All 50 states

The current [196-question catalogue](../../docs/JURISDICTIONS.md) has **two dedicated state packs**. Neither records independent practitioner sign-off. The 69 MPRE-style questions and 21 original mixed-label dilemmas stay separate. The figures below are proposed cumulative targets after review. Work can move earlier when a local reviewer and current primary materials are available.

| Stage | States | Cumulative target |
| --- | --- | ---: |
| Audit existing packs | California (20 questions), New York (33 questions) | 2 |
| First new pack | Nevada | 3 |
| Remaining complete examples | Washington, Texas, Ohio, Minnesota, Nebraska, Idaho, Maine | 10 |
| Partial examples A | Arizona, Colorado, New Mexico, Utah, Wyoming, Montana, Oregon | 17 |
| Partial examples B | Alaska, North Dakota, South Dakota, Iowa, Kansas, Missouri, Wisconsin | 24 |
| Partial examples C | Illinois, Indiana, Michigan, Kentucky, Tennessee, West Virginia, Virginia | 31 |
| Partial examples D | North Carolina, Florida, Georgia, Alabama, Mississippi, Louisiana, Arkansas | 38 |
| Partial examples E | Connecticut, Delaware, Massachusetts, New Hampshire, New Jersey, Pennsylvania, Rhode Island | 45 |
| State stubs | Hawaii, Maryland, Oklahoma, South Carolina, Vermont | 50 |

Start gathering sources for the five stubs in the first stage. Open a parallel track for **D.C., Puerto Rico, Guam, the U.S. Virgin Islands, the Northern Mariana Islands and American Samoa**. Keep those six visible individually. Ask for language review where needed. A model rule, a national exam question or a neighboring jurisdiction cannot substitute for local authority.

### Beyond the United States

| Priority | First release criterion |
| --- | --- |
| England & Wales and Canada | Recheck the 28 SQE-style exercises. Obtain provincial review for Canada’s 25 questions across Ontario, British Columbia and Saskatchewan. Keep the five Canadian email assignments ungraded. |
| Singapore, Hong Kong and Ireland | Recruit a legal reviewer for each system. Map the applicable profession, regulator, source language and official materials. Test one matched scenario and then five local questions. |
| Further systems | Use the [27-place community list](../../js/data/jurisdictions.js) and requests to recruit the next reviewers. Separate England & Wales, Scotland and Northern Ireland. Identify state, province, territory or profession where the country alone is insufficient. |

The U.S. creator supplies a useful workflow. International releases need their own source templates and review records. Follow the same checks for translations, with the original text available alongside the translation.

## Delivery order

| Work | Finish line |
| --- | --- |
| A · Launch and landing | Prototype the two entry points and one section of street. Compare current and proposed captures at walking and overview zoom, including 390 px portrait. |
| B · Headquarters and source audit | Ship the curated desk independently of any live model. In parallel verify the existing six shelves and reconcile Nevada. |
| C · Walkable library | Add the room, reciprocal door, Travel actions and reading stations. Reuse the rule viewer with access checks specific to the room and office. Run the two-office demonstration and the Nevada pilot. |
| D · Scale | Approve the first three packs, then work through the table. Publish separate counts for available rules, playable questions and reviewed packs. |

**Engineering checks.** Update [zones](../../js/world/zones.js), [props](../../js/world/props.js), [interactions](../../js/main.js), the upgrade description and the [shared-room checks](../../tests/room-logic.test.mjs) together. Shared zones derive from the zone list. Test reciprocal doors, collisions, zoom, old saves, reconnects, muted and reduced-motion modes, offline access and keyboard focus. Check a single shelf bay in Canvas and WebGL before deciding on a renderer change. Keep the simpler implementation if it meets the readability and performance targets. Run the build, tests, release checks and online smoke tests before shipping game changes.

**First playtest.** Give a new player only the prompt “A partner forwarded an email by mistake. Find the applicable rule.” Observe whether they can find the library, reach the right source and explain the difference between the two exercises. Record where they stop. Fix that step before adding more cases.

### Running the design study

Open **LawScape-Astra.html** locally. For a fresh checkout, run `node planning/mars/build.mjs` from the project root to recreate the portable file. To refresh the source catalogue at its pinned revision, pass the path to an Ethics Check checkout as argument one. The builder verifies all 56 paths and their status totals. Alternatively use `npm start` and open `/planning/mars/index.html`. The tour reads no player data. Only explicit external links need a connection. The game’s public package excludes this planning folder.
