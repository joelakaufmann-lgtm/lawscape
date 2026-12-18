# LawScape package verification

Run from a checkout with Node.js 22 or later; no npm dependencies are required:

```sh
npm run build
npm test
npm run release:check
```

The game tests cover avatar rendering and migration, 39 zones and their
interactions, 286 graded questions, 228 ungraded cases, mail and study time, six writing assignments, two
six-document synthetic matters, the capstone, persistence, rewards and resets.
The static check verifies the `game.html` browser entry point and generated bundle.
The public `index.html` shares the browser bundle for its live destination previews. Only `game.html` starts the game.

The release check validates the public file allowlist, file sizes and SHA-256
checksums, source/package equality, local documentation and game asset links,
bundled reference files, avatar/world modules and the visible version number.
`dist/release-manifest.json` records every packaged file, version and source
commit. It excludes itself from the checksum list. For local builds the commit
identifies the checkout's HEAD; uncommitted changes are reflected in file hashes.
GitHub Actions builds from a committed checkout.

The playable package includes all 39 destinations, the expanded attorney
creator, Shannon’s and courtroom characters, BarMail, the apprenticeship and
document-review activities, the public Law Library and the pre-Mars demo video.
The browser renders the game using local WebP textures in `assets/mars` and
canvas geometry. Linked sites, the live globe and streaming full Court
recordings need network access. Browser dictation can also use a remote service.

Clean checkouts reuse Arizona entries from the committed rule library when
the private `Ethics Agents/` archive is absent. Every other collection rebuilds
from public authoring files. These checks cover software and package integrity.
They cannot certify current law or substitute for review of the answer keys.
Solo saves use browser storage. The invited online firm has separate server-owned accounts.

Pack tests cover the opening sequence, saved selections, grading across all levels, local rule links, server enforcement and stable legacy content.

Before publication, also exercise the packaged build in a fresh browser:
create an attorney, visit all 39 zones, answer BarMail, open the journal
and evidence files, check the four library stations, Ask LQ-AI and the globe, try the tailor, depot, cafe, garden, exhibits, darts and court doors, then reload and
continue. Repeat the main flow at a mobile viewport. After publication, compare
the live manifest and asset hashes with the deployment artifact and repeat the
browser smoke test. See [Deployment](DEPLOYMENT.md).
## Verify simulated oral argument

The game includes the Ask Supreme Court 0.3.1 session engine, dated briefs,
replay transcripts and nine short audio clips in `assets/mars/rehearsal/`.
LawScape loads the selected case on demand. The regular build works without
a plugin, an API key or a second checkout.

Run `node --test tests/rehearsal-data.test.mjs` for case coverage and
session checks. With Playwright, run `node tests/rehearsal-smoke.mjs dist/game.html`
to try the desk and lectern on desktop and mobile. Set `PLAYWRIGHT_PATH`
and `CHROME_PATH` for a separate browser toolchain.

With a disposable local firm running in development mode, use
`node tests/rehearsal-online-smoke.mjs` to check two players. The script
creates two test accounts on loopback and checks that rehearsal answers
stay out of account storage, HTTP requests and room messages. Set
`REHEARSAL_PORT` for a port other than 8787. Start with an empty courtroom.

Run `node tests/live-moot-smoke.mjs` against the same local firm to check
live hosting, gallery entry, playback, follow-ups, rejoining, draft privacy
and cleanup. By default the test decodes the original clip and inspects a
mock speech queue. Set `MOOT_DEVICE_VOICE=1` to exercise browser speech.
The server’s compact question index in `server/live-moot.mjs` is checked
against the bundled materials by `tests/live-moot.test.mjs`.

For an offline source check, run `node scripts/import-rehearsal.mjs --check`.
It reads the installed 0.3.1 plugin and the matching browser release in
`../ask-supreme-court`. Use `--plugin` and `--source` to specify their root
directories. Omit `--check` to restore the pinned data and engine files.
The adapted LawScape page, styles and client are maintained separately.

## Measure the first dome overview

Start the local game with `npm start`. With Playwright available, run
`node scripts/measure-overview.mjs 20` from a second terminal. Set
`PLAYWRIGHT_PATH` to the module directory and `CHROME_PATH` to an installed
Chrome executable if using a separate browser toolchain. Set `PORT` in both
terminals for a port other than 8000.

Each pass opens fresh solo browser contexts at 1360 × 768 and 390 × 844, enters
the street, settles at 80% and samples 700 ms around the first and second pulls
to the overview. Each output line gives frame counts, p95 and peak intervals in
milliseconds. Compare like hardware and browser settings. These are local frame
intervals, excluding initial download time. Check the first peak against 100 ms
and the warm p95 against 34 ms. A physical touch test and a loaded firm require
separate checks.
