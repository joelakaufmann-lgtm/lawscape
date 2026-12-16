# LawScape package verification

Run from a checkout with Node.js 22 or later; no npm dependencies are required:

```sh
npm run build
npm test
npm run release:check
```

The game tests cover avatar rendering and migration, 35 zones and their
interactions, 286 graded questions, 60 ungraded cases, mail and study time, six writing assignments, two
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

The playable package includes all 35 destinations, the expanded attorney
creator, Shannon’s and courtroom characters, BarMail, the apprenticeship and
document-review activities, the public Law Library and the pre-Mars demo video.
The browser renders the game using local WebP textures in `assets/mars` and
canvas geometry. Only opening linked sites or the live globe needs network
access in solo play.

Clean checkouts reuse Arizona entries from the committed rule library when
the private `Ethics Agents/` archive is absent. Every other collection rebuilds
from public authoring files. These checks cover software and package integrity.
They cannot certify current law or substitute for review of the answer keys.
Solo saves use browser storage. The invited online firm has separate server-owned accounts.

Pack tests cover the opening sequence, saved selections, grading across all levels, local rule links, server enforcement and stable legacy content.

Before publication, also exercise the packaged build in a fresh browser:
create an attorney, visit all 35 zones, answer BarMail, open the journal
and evidence files, check the four library stations, Ask LQ-AI and the globe, try the tailor, depot, cafe, garden, exhibits, darts and court doors, then reload and
continue. Repeat the main flow at a mobile viewport. After publication, compare
the live manifest and asset hashes with the deployment artifact and repeat the
browser smoke test. See [Deployment](DEPLOYMENT.md).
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
