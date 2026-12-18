# Contributing to LawScape

LawScape is a browser RPG about practicing law on Mars. Writers can draft a witness answer. Lawyers can check an objection or citation. Artists and developers can build a courtroom and make it work for a spectator who arrives mid-trial. A useful first contribution gives the player **one decision, a consequence they can see and a chance to try again**.

Start with the [player guide](docs/PLAYING.md), [playable jurisdictions](docs/JURISDICTIONS.md) and [changelog](CHANGELOG.md). The [roadmap](ROADMAP.md) contains ideas at different stages. Check the relevant room and tests before describing a proposal as playable.

| I want to contribute… | Start here |
| --- | --- |
| An assignment, criminal file, client interview or press encounter | [Four career paths](#four-career-paths) |
| A witness, exhibit, objection or examination | [Deposition simulation](#deposition-simulation) |
| A criminal trial, oral submission, objection or jury exercise | [District Court of Mars](#district-court-of-mars) |
| An appeal, bench question, live argument, historical recording or Justice profile | [Supreme Court of Mars](#supreme-court-of-mars) |
| An ethics pack, source check, writing task or study tool | [Learning and legal research](#learning-and-legal-research) |
| A debate, character, building, sound or multiplayer feature | [Other ways to contribute](#other-ways-to-contribute) |
| A studio, office or General Counsel encounter | [Room and mentor proposals](#room-and-mentor-proposals) |
| Code, a reproducible bug report or a review | [Local workflow](#local-workflow) and [pull requests](#pull-requests) |

## A first contribution without code

Play the activity once. Open a [GitHub issue](https://github.com/joelakaufmann-lgtm/lawscape/issues) with the room, role, facts available to that role, proposed dialogue, expected response and one alternative outcome. A short table works well.

| Moment | What the player knows | Choice and consequence |
| --- | --- | --- |
| Dispatch calls | The signed order says 120 mugs. A loading slip says 120 crates. | Hold the van and request a recount. Dispatch produces a revised slip. |
| Dispatch calls back | The revised slip lists 12 crates of 10 mugs. | Release the shipment. Ask the player which document changed their answer. |

This example follows Widget’s existing exercise. For your own pitch, identify **what changes** and **what must still work**. A content contribution can stop at the script, evidence and expected outcomes. Use original, fictional facts. For real legal material include the jurisdiction, source link, pinpoint, date and limits of the source. Keep client information, private player records and personal contact details out of public issues and agent prompts.

## Four career paths

Choose a path at character creation. To compare paths on the same attorney, use **My Library → Press notes** or **Change career path** at an interview. Careers set an office shortcut in Travel and a press story. All four share BarMail, the firm apprenticeship and the wider city.

| Career and key | Walk the path | A useful first addition |
| --- | --- | --- |
| **Firm** · `firm` | Visit Linda at Hardsell & Firestone, work at an associate desk and take the elevator to the conference room. | Write a partner follow-up about settlement authority. Contrast the public hearing date with the client’s private limit. |
| **In-House** · `in-house` | Visit Widget, Inc. Try Order 018 in the lobby, inspect the contract on Legal (3), visit executives (4) and the boardroom (5). | Give Dispatch a second discrepancy to resolve. Keep the lobby preview replayable and separate internal board advice from a public update. The GC encounter below is proposed. |
| **Public Defender** · `defense` | Enter the Public Defenders Office, take the missing mineral sample file at the lawyer’s desk, then use the jail visiting table. Interview Lithy-Um, the defendant, or the witness. Ask Nora about case law. | Add a client follow-up that changes how defense counsel tests a witness account. Identify which detail stays with the client. |
| **District Attorney** · `prosecution` | Call Mateo from DA reception, pick up the prosecution file inside and interview the witness at the jail. | Give the prosecutor a conflicting witness statement. Ask what can be checked before addressing a reporter. Keep the defense interview inaccessible. |

### Keep roles and consequences separate

- **Career, case file and courtroom seat are different choices.** The player represents the defendant on the Public Defender route. A defendant is a character in the case. The mineral file’s active role comes from the office where the file was picked up. The separate *Mars v. Moneybags* trial assigns counsel seats at the hearing.
- **Test the boundary.** Take the defense file, interview the client, switch careers, then take the DA file. Confirm the witness interview works and the prosecution cannot request the defense client interview. Return to defense and check that its prior notes survived.
- **Keep reception available.** Calling Mateo from reception is free. Entering the privileged meeting and insisting on disclosure are separate game decisions with separate Ethics costs. Make the warning visible before each choice.
- **Test the press anywhere.** Reporters at MBC and both courts work without a mineral file. Walking away, declining and confirming a disclosure are distinct actions. A confirmed disclosure can cost up to 45 Ethics. Keep one private result per path across reporters, reloads and career changes. Replaying the same path must never levy a second penalty. Exercise the fictional Order 7 practice separately.

Start in [career definitions](js/data/careers.js), [office and jail layout](js/world/east.js), [Widget’s preview](js/ui/widget.js), [case and press actions](js/dome-life.js) and [clerk cases](js/data/clerk-cases.js). Check older saves in [state normalization](js/state.js) and online actions in [account logic](server/account-logic.mjs).

```sh
node --test tests/career-press.test.mjs tests/dome-life.test.mjs tests/clerks-and-crew.test.mjs
```

## Deposition simulation

**Law Firm → elevator → 2 · Conference Room → Review file → conference table.** Try the same file under both federal and California exercise settings. Start with *Penrose v. Juris Stationers* for a small example. The table also offers *Nguyen*, *Sandoval*, *Warehouse Partners* and *Bhatt*.

| Side | Player decision | What to write and test |
| --- | --- | --- |
| **Defend** | Object on a specific ground or let the question pass within 20 seconds. | Include a clean question, a plausible wrong ground, a missed objection and a reason for the correct call. Check timeout, pause and resume. |
| **Take** | Ask a clean question or handle an objection without a countdown. | Give opposing counsel a reason to intervene. Show what happens on withdrawal, pressing ahead and a corrected question. |

### Add a file or an examination turn

1. Trace [the file and objection catalog](js/data/deposition.js) and [additional files](js/data/deposition-files.js). Use a stable file ID, synthetic witnesses, counsel, a short chronology and documents with consistent exhibit IDs. Identify the fact each question is meant to establish.
2. For each side, provide the question, witness response, intended flaw or clean call, explanation and applicable rule source. Check both exercise settings. Cite authority for any new real-world rule and identify any simplifying assumption.
3. Distinguish marking a document from introducing it. Try asking about it too early. Check that the witness, reporter, wall display, exhibit viewer and spectators see only what the current step permits.
4. Follow a decision through [session rules](js/deposition.js), [scene timing](js/deposition-scene.js), [table UI](js/ui/deposition.js) and [review ledger](js/deposition-ledger.js). Keep scoring in the game actions. Check the first run of each side, repeat practice, a break, an early exit and the Markdown review. A replay should follow the existing practice reward rules.
5. Test captions with voices off, speaker order with voices on and interruption on close. Make sure the clock does not expire while the player is still listening to the question.

```sh
node --test tests/deposition.test.mjs tests/deposition-audio.test.mjs
```

## District Court of Mars

**District Court → Mock Jury** at the bench, or **Ask to preside** in chambers. In *Mars v. Moneybags*, prosecution and defense examine witnesses, address objections, argue from the evidence and ask for a finding. The trial record includes Hem, the defendant, a signed receipt and the Gate 4 image. The jury deliberates on this record. Appellate argument follows a different route below.

### Write a trial exchange

1. Read [the trial script](js/data/district-trial.js) and [shared hearing rules](js/data/mock-court.js). Pick one disputed issue, such as whether a witness could identify the person at the gate. List the facts available at this step before writing a line.
2. Write both sides of the exchange. Supply the speaker, stage position, prompt, available moves and response to each move. Give the judge a question that makes counsel point to an exhibit. Explain what remains uncertain. Keep excluded material out of later findings.
3. Check [the hearing panel](js/ui/district-trial.js), [courtroom staging](js/ui/trial-stage.js) and [online hearing](server/mock-court.mjs). Play both sides privately, then try hosting, joining as opposing counsel and watching from the gallery. Check a late arrival, an occupied seat, reconnecting and leaving the room.
4. If the record changes, review [jury reasoning](js/data/jury.js), [the jury panel](js/ui/jury.js) and [server validation](server/jury.mjs). Compare the nine voting jurors and verify both alternates stay out of the vote with **What if?** alternatives. A clearer image can affect identification without establishing knowledge. A local hypothetical must leave the shared finding intact.

```sh
node --test tests/district-floor.test.mjs tests/jury.test.mjs tests/room-logic.test.mjs
```

## Supreme Court of Mars

Start at the **Great Hall information desk** or **courtroom lectern**. Choose the mode before editing. A recorded line, a historical transcript and a newly written question need different handling.

| Activity | Contribution and source |
| --- | --- |
| **Vale v. Dome Transit** · Quick practice | Write a short answer and specific feedback for either side of the invented tram rule in [quick practice](js/ui/oral-argument.js). Test retry and on-record review. |
| **Vega v. Movemo** · Fictional appeal | Interview P.I.X., handle objections, seal the record and argue what a safe stop means. Edit [the appeal](js/data/appeal.js) and shared hearing rules. Test the two 90-second allocations, Vega’s optional 20-second rebuttal and a pending answer at the light. The bench decides the appeal. |
| **Take the lectern / From the briefs** · Private rehearsal | Start with *Jouppi v. Alaska*. Revise a reply and compare the follow-up. Keep recorded material hidden until the player asks to reveal it. Trace [the panel](js/ui/rehearsal.js) and [rehearsal case index](assets/mars/rehearsal/cases.js). |
| **Argue in court / Host live argument** · Robot bench | Follow [the moot engine](js/data/live-moot.js), [lectern UI](js/ui/live-moot.js) and [live session](server/live-moot.mjs). Test a pass, follow-up, yield, late spectator and host departure. Only counsel submits. Spectators see submitted history. Drafts stay local. |
| **Recorded argument** · Listening and research | Check [recording controls](js/ui/argument.js), [timed record](js/data/argument-record.js) and [requests](js/data/argument-requests.js). Verify speaker, timestamp, caption and replay against the source. A requested hearing is a candidate for research. |
| **Recess, chambers and Great Hall busts** | Add a sourced reading or improve a guided question using [Justice sources](js/data/justice-sources.js), [former Chief Justice sources](js/data/chief-sources.js) and [the library](js/data/justice-library.js). Check offline reading, citations, search and returning from a personal recess. |

### Propose a new argument or bench question

Include the docket, posture, question presented, advocate and side, record limits, brief page, transcript page or audio timestamp, and source links. State which assets may be redistributed. Write one plausible answer and two follow-ups triggered by different claims. For example, compare “The record is complete” with “We need more evidence.” Explain what fact or limiting principle each follow-up tests.

Label original clips **Court audio**, a reading of actual words **Transcript**, and invented exchanges **Simulation**. Preserve the distinction in captions and exports. Follow [Court voices](docs/COURT-VOICES.md). Test autoplay where enabled, muted playback, manual replay and text-only fallback. Use a clearly identified simulation for a new judicial response.

```sh
node --test tests/oral-argument.test.mjs tests/live-moot*.test.mjs tests/rehearsal-data.test.mjs tests/learning-resources.test.mjs
node --test tests/mars-court.test.mjs tests/justice-*.test.mjs tests/moot-stage.test.mjs
```

## Learning and legal research

LawScape started with two goals. Make learning professional responsibility fun, and let players explore ethics questions from around the world. A realistic dilemma can have different answers in different places. Make the controlling facts and jurisdiction easy to find, and explain why each tempting alternative fails.

### BarMail and jurisdiction packs

Start with [current coverage and review status](docs/JURISDICTIONS.md) and the [authoring formats](content/README.md). The catalog includes state packs, US MPRE-style questions, Canada, England & Wales SQE-style practice and original LawScape dilemmas. Mixed practice rotates scored material. Hawaiʻi, Idaho, Maine and Nebraska offer ungraded practice. A research guide, a visitor’s flag and an available question pack each describe something different.

1. **Pitch one scenario first.** Use an issue to propose a jurisdiction, subject, level, primary sources and proposed reviewer before drafting a full pack. **Journal → Firm jurisdictions** lets a player prepare a local request and decide whether to submit it.
2. **Source the answer.** Identify the governing legal system and regulator. Link the operative rule, pinpoint and effective date where available. Include the snapshot date and an unofficial translation label when needed. Separate fictional Mars rules, adopted local rules, model rules and exam conventions.
3. **Write the email.** Give it a stable ID, level, subject, sender, enough facts to decide and one defensible best reply. Explain each response with a rule and a fact. Preserve existing IDs so saved answers and notes still resolve. Use original, unofficial exam-style questions. Never copy recalled or secure examination content. Link MPRE-style contributions to the NCBE’s public preparation materials.
4. **Document review.** Record the reviewer, scope, date, rubric version and unresolved questions. Label pending review explicitly. Propose unreviewed material as ungraded practice. Existing scoring alone does not establish practitioner approval.
5. **Verify the player experience.** Check a fresh attorney, pack switching, Mixed practice, replay and reload. Confirm that ungraded practice leaves gold, Ethics, billable time and progress unchanged. Rebuild generated modules and answer keys with their sources. Review any registry revision changes.

| Change | Authoring entry point | Focused build |
| --- | --- | --- |
| State emails and short scenarios | [California](content/questions/california/scenarios.json), [New York](content/questions/new-york/NY_Ethics_Email_Scenarios.md) and [state Markdown example](content/questions/us/wa.md) | `npm run states:build` |
| Exam-style questions | [MPRE](content/questions/mpre/MPRE_Associate_Email_Scenarios_Additional_20.md) and [England & Wales](content/questions/england-wales/SQE_Ethics_Email_Scenarios_UK.md) | `npm run mpre:build` or `npm run sqe:build` |
| Rule collections | [US reference sources](content/references/us/SOURCES.md) and [rule generator](scripts/build-rule-library.mjs) | `npm run rules:build` |
| Canada, original dilemmas and pack routing | [Canada](js/data/canada.js), [ethics](js/data/ethics.js) and [practice packs](js/data/practice-packs.js) | `npm run build` |

### Writing, notes and the Law Library

- **Firm apprenticeship.** Start in [matter files](js/data/apprenticeship.js) and [progress rules](js/apprenticeship.js). Connect a writing assignment to a passage the player can flag. Add a partner reply that explains how to improve the draft. Test the two file reviews, six assignments and capstone unlock.
- **My Notes and the study list.** Follow [the notebook](js/notes.js), [topic links](js/data/note-topics.js) and [study list](js/study-list.js). Verify that scored history follows the correct attorney and session-only exercises stay transient. Check a second attorney on the same device.
- **Research practice.** Check [the ethics atlas](js/data/ethics-atlas.js), [source exercises](js/data/source-checks.js) and [case search](js/ui/case-law.js). A useful task asks players to locate a dated source, identify a missing fact or notice a coverage limitation. Preserve publisher links, clearly identify partial coverage and exercise offline lookup before adding a service dependency.

```sh
node --test tests/jurisdiction-packs.test.mjs tests/canada.test.mjs tests/apprenticeship.test.mjs
node --test tests/notebook.test.mjs tests/note-*.test.mjs tests/study-list.test.mjs tests/library-expansion.test.mjs
```

## Other ways to contribute

| Area | A focused contribution | Check before review |
| --- | --- | --- |
| [AI debate](js/data/agent-debate.js) and [Four minutes for water](js/ui/water-replay.js) | Add a factual change that tests the limits of delegated authority. | Try three participants, a tie and a host change. Keep the private replay separate from shared votes. See `tests/agent-debate.test.mjs` and `tests/water-replay.test.mjs`. |
| [LQ HQ](js/world/lq-lobby.js), [regulatory map](js/ui/regulatory.js) and [MBC reporting](js/ui/legalquants.js) | Add a cited exhibit, research prompt or readable dispatch. | Preserve attribution and access rules. Check the experience with an unavailable provider and keep personal keys out of shared state. |
| [Campus and travel](js/data/campus.js), [tutorial](js/ui/tutorial.js) and [characters](js/entities/crew.js) | Improve directions, a station label or a character’s route. | Walk there and back, try Travel, check collision tiles and confirm that the tutorial can resume after the detour. |
| [Homes and furnishings](js/world/luxury.js), [collectibles](js/data/collectibles.js) and [economy](js/economy.js) | Add a delivery preview or improve a villa interaction. | Check affordability, repeat purchase, reload, guest access and the return path from the pool. |
| [Voice](js/audio/voice.js), [soundtrack](js/ui/soundtrack.js) and accessibility | Fix overlapping speech, add a caption or improve a keyboard path. | Try muted audio, missing voices, reduced motion, narrow screens, focus after dismissal and leaving mid-line. Document asset origin and permission. |
| [State Bar registry](js/ui/registry.js) and [visitor ledger](js/data/court-flags.js) | Improve a jurisdiction label, flag description or anonymous display. | Keep the historical visitor count, optional signed jurisdictions and license review separate. Use synthetic accounts and test removal. No player directory belongs in a patch. |

**Watch for work in progress.** The local 0.38.0 draft includes an unreleased Kids’ Court School witness demo. If your checkout includes it, use the fictional bicycle scenario and adult testers. Check the scripted fallback, asking for clarification, waiting through an objection and taking a break. Keep this exercise free of verdicts and scores. Exclude real children’s information and actual case details from examples and test artifacts.

## Room and mentor proposals

These four one-page proposals are invitations for future work. Each includes a prompt you can copy into a coding agent. You can contribute dialogue, a room sketch, a test or an entire playable encounter. The two office proposals are **alternative homes for one mentor**. Choose the setting that fits your idea.

| Proposal | How the player finds it | First contribution |
| --- | --- | --- |
| [Podcast Studio](docs/contributing/podcast-studio.md) | Mars Broadcasting Center → Newsroom → Studio | Adapt a three-take interview using the [episode template](docs/contributing/episode-template.md). |
| [Office A · Law Firm](docs/contributing/firm-office.md) | Hardsell & Firestone → side entrance → Associates’ Floor | Coach an associate through a settlement call. |
| [Office B · LQ HQ](docs/contributing/lq-office.md) | LQ HQ → elevator → Conference Room | Run office hours on checking a citation before a demo. |
| [In-House · Widget, Inc.](docs/contributing/widget-gc.md) | Widget lobby → floor 3 Legal → floor 4 General Counsel → floor 5 Boardroom | Play the GC or write the board briefing for an optional mentor. |

### Add the first playable interaction

1. Pick one location and one fictional dilemma. A room sketch, dialogue tree or test is a useful contribution. Ask before adding a real nameplate, likeness or proposed public credit.
2. For a new room, register a zone and campus entry, connect both doors, and check that the spawn, exit and interaction tiles are walkable. Add map directions and a station label. A desk in an existing room can use its current route.
3. Start with a private, ungraded encounter. Check keyboard, click and touch controls, closing and reopening, and a second visitor. Keep answers out of shared chat and saves unless the activity explicitly calls for sharing.
4. Include a before-and-after route and explain which existing interactions still work. Use the proposal’s agent prompt and the workflow below.

## Local workflow

Use Node.js 22 or later. In a clone of your fork, start a focused branch. Pick a descriptive name for your change.

```sh
git switch -c codex/deposition-exhibit
npm ci
npm run build
npm start
```

Open [the local game](http://127.0.0.1:8000/game.html). Use a disposable browser profile for save and migration tests. Rebuild after editing source modules and refresh the page. The local server serves the checkout. The public package is generated in `dist/`.

### Where code belongs

| Responsibility | Find it here |
| --- | --- |
| Entry points, station actions and panels | [game.html](game.html), [main](js/main.js), [campus UI](js/ui/campus.js) and [styles](css/mars.css) |
| Rules, scoring, persistence and migrations | [actions](js/actions.js), [state](js/state.js) and [progress](js/progress.js) |
| World layout and rendering | [zones](js/world/zones.js), [eastern district](js/world/east.js) and [renderer](js/engine/renderer.js) |
| Multiplayer messages and authoritative checks | [protocol](js/online/protocol.js), [client room](js/online/room.js), [server room](server/room-logic.mjs) and [accounts](server/account-logic.mjs) |
| Browser bundling and packaged assets | [bundler](scripts/build.mjs), [public file list](scripts/site-files.mjs) and [release checks](scripts/check-release.mjs) |

Use the named imports and exported declarations supported by the project’s browser bundler. Edit source files and regenerate `js/lawscape.bundle.js`. Keep unrelated files out of public asset directories, which can be copied recursively. Inspect the generated diff and `dist/release-manifest.json` before proposing new assets.

### Test the change

Run the targeted tests in the relevant section while developing. Before submitting a code or content change, run the full checks from the project root.

```sh
npm run build
npm test
npm run release:check
git diff --check
```

For a documentation-only change, check relative links, commands and proposed player routes against the checkout. The [build guide](docs/BUILD.md) explains package verification. Browser smoke tests run separately. With Playwright and Chrome available, follow the instructions at the top of the relevant script, such as [career and press](tests/career-press-smoke.mjs), [Great Hall](tests/great-hall-smoke.mjs) or [rehearsal](tests/rehearsal-smoke.mjs).

### Multiplayer, AI and privacy

Run `npm run online:check` for server changes. Follow [local multiplayer setup](docs/ONLINE.md) to start `npm run online:dev` with disposable local identities. Run `npm run online:smoke` in a second terminal against that local Worker. Keep development identity settings, provider credentials and local test data outside commits.

- **Define the audience.** A private rehearsal, an unsubmitted draft, a room chat message, a firm-visible Justice exchange and a submitted gallery answer have different audiences. Document exactly what another player can see, download or recover after joining late.
- **Check both sides.** Test the active player and a second client. Attempt a wrong-role action, duplicate submission and stale turn. Leave, reconnect and change rooms. Confirm the server rejects invalid actions and that rewards, penalties and votes apply only as intended.
- **Plan for missing services.** Use scripted responses or local fixtures where available. Exercise provider errors, timeouts and quota exhaustion. Explain what leaves the device before adding a live request. Use fictional questions and remove sensitive content from logs and screenshots.
- **Protect saves.** Load an earlier save and a fresh one. Add a migration test when changing a saved ID or retiring a room. State what survives closing a panel, reloading and starting a new attorney.

### Copyable brief for a coding agent

```text
Read CONTRIBUTING.md and the relevant section of docs/PLAYING.md.
Task: [one change]. Entry route: [room, station, role and mode].
Before editing, trace the existing data, UI, actions, saves and tests.
Preserve current work in the checkout. Use fictional examples only.
Implement the smallest complete interaction with feedback and an exit.
Check one alternative answer, a replay and a prior save. For multiplayer,
test the other player's view and denied actions with local identities.
Run the relevant checks from CONTRIBUTING.md. Report changed files, the
exact route, results, remaining limitations and any source review needed.
Leave publication and deployment to the maintainer.
```

## Bugs, feedback, and complaints to HR

Use **BarMail → Email HR** to prepare a bug report, working-conditions complaint or suggestion. You can review the prefilled issue before submitting it. You can also [open an issue directly](https://github.com/joelakaufmann-lgtm/lawscape/issues).

Include the game version, browser, device, solo or local multiplayer mode, career, room, seat, steps, expected behavior and actual result. For a timing problem, mention voice settings and the last line you heard. Use a minimal fictional reproduction. Omit raw saves, credentials, real case files and private chat exports.

## Pull requests

Use this checklist in the description. Mark items that do not apply and say what you did not test.

```md
- Player change and reason:
- Route to reproduce, including career, side and mode:
- Alternative outcome, retry and exit:
- Sources, permissions, jurisdiction and review status:
- Save compatibility, scoring and who sees each change:
- Commands run and results:
- Desktop and phone screenshots or a short walkthrough:
- Known limits and questions for review:
```

Keep the diff focused. Include generated outputs required by the change and credit contributors only with their permission. A draft pull request is a good place to ask for legal, accessibility or gameplay review.
