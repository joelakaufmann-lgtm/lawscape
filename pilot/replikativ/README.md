# LawScape water dispute

Open `water.html` in a modern browser from the full game checkout. The standalone developer kit provides `LawScape-Water-Pilot.html` with a verification panel. Generate that file in `output/simulation-review/` with `node pilot/replikativ/playable.mjs` after installing the development dependencies. The file works offline without a game account, JVM, server or model key.

Choose **All 32 cases → 21**, advance two minutes and predict the answer. Click **Compare deputy availability** and advance to the deadline. Compare cases 19 and 21 to isolate the lien, then 21 and 22 to isolate the available deputy. The big clock shows remaining time. The event table shows elapsed time.

**32 / 32 verified → Check all 32 locally** repeats the comparison between recorded JVM results, the frozen fixture and browser rules. For a new Replikativ execution use the instructions below. All inputs are fictional. The game has no real water, payment or message effects.

## Reproduce from the project or extracted kit root

The zip includes the standalone pilot and its sources. The full game and multiplayer host are separate. In the kit, verify the files before running them with `shasum -a 256 -c SHA256SUMS` or `sha256sum -c SHA256SUMS`. This manifest detects file changes and is not a signature.

The JavaScript acceptance tests need only Node. We used Node 22.22.2. Run these commands from the folder containing the top-level package.json.

```sh
node --test tests/water-replay.test.mjs
```

For the simulation, use a POSIX environment, JDK **22** (tested with 22.0.2), Clojure CLI supporting `-Sdeps` and `-Srepro` (tested with 1.12.8.1686), curl and tar. Use a clean development environment. Point JAVA_HOME at the JDK and put java, clojure and node on PATH. Each simulation JVM uses a maximum heap of 3 GiB. First resolution needs access to GitHub codeload, Maven Central and Clojars. No repository or model credentials are required. No npm installation is required for the following run.

```sh
java --version
clojure -Sdescribe
node pilot/replikativ/run.mjs --suite --handoff
```

Expect the two-process restart to match uninterrupted results, the Simmis simulation suite to pass 26 tests / 280 assertions, 32 JVM rows to match, 128 proposals, an unchanged parent and a generated JS module digest of `c0f64c9e39704c481ef98e9d9259152996c01a7743d173244664e202040fc707`. The runner checks both Foerster mean absolute errors against 0.03. The archived estimates were 0.010625 and 0.01240234375.

- No flags runs just the pilot. `--suite` runs upstream tests first. `--handoff` by itself runs only the two-process check.
- The batch receipt for the latest run goes to `pilot/replikativ/.cache/latest.json`. The original run and clean restart receipts are in `pilot/replikativ/evidence/`. Compare cases, counters and content hashes. The start time and runtime will vary.
- The runner checks the frozen acceptance set, downloaded Simmis archive, selected source files and 179 resolved JARs against `runtime-lock.json`. For a local checkout, set SIMMIS_DIR to a trusted, clean Simmis tree at `522c1faf18ca6185ee07525718a64a9bd31121f4` containing `runtime/`. This override skips the archive check. Inspect changed dependencies or sources before updating any lock. The local cache is for trusted code only.
- For resolution errors check the JDK in JAVA_HOME, Clojure CLI version and network access. For mismatches preserve the current fixture and receipts. Compare the first divergent case in the per-batch `.cache/batch-*/results.json` with the independent JS trace. A digest error is a reason to inspect differences.

## What to inspect

| Path | Responsibility |
| --- | --- |
| `pilot/replikativ/fixtures/water-v1.json` | Pre-implementation acceptance set. Only the three facts per case enter the batch JVM. |
| `pilot/replikativ/src/lawscape/desk.clj` | Reviewed Dvergr script. Only water/propose is granted. |
| `simulation.clj` in the same directory | Host checks and Simmis desk / garden rules. |
| `record.clj` and `restart.clj` | Datahike db-with comparisons and file-backed clean handoff of two synthetic cases. |
| `radio.clj` | Separate Foerster / Spindel observation model with exact posterior checks. |
| `checks.clj` and `water.clj` | Refusal checks and JVM entry point. |
| `js/data/water-replay.js` | Independent reference, validator and in-memory fallback. |
| `js/data/water-replay-pack.js` | Generated simulation data. |
| `js/ui/water-replay.js` | Local exercise. The full game supplies only an optional mandate. |

Read the accompanying technical HTML for all 32 traces and the proposed firm-lien challenge. The planned 9–14-player exercise has not been conducted.

## Optional development checks

To run the offline browser smoke test, install Playwright and its Chromium browser in a development copy of the extracted kit. An existing Playwright module directory and Chrome executable can be supplied via PLAYWRIGHT_PATH and CHROME_PATH. Those paths should be absolute. The test opens a fresh offline profile.

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/water-pilot-smoke.mjs --standalone
```

For an intentional maintainer rebuild only, install the declared esbuild dependency with `npm install`. A reviewed update of the evidence and game module uses `node pilot/replikativ/run.mjs --suite --handoff --write`. Then run `node pilot/replikativ/playable.mjs` and repeat the browser test. The newly generated standalone page goes to `output/simulation-review/`. Refresh kit copies and its checksum manifest separately. Do not use --write to investigate a validation failure.

In the **full game repository** rebuild with `npm run build`. Run `npm test`, `node tests/water-pilot-smoke.mjs --dist` and `node tests/water-debate-online-smoke.mjs` with the relevant development dependencies. Visit District Court of Mars → Judge’s Chambers → AI debate. The in-memory room test covers local handlers. A real staging network and human playtest remain release checks.

## Sources and scope

[LawScape](https://github.com/joelakaufmann-lgtm/lawscape) · [Simmis](https://github.com/replikativ/simmis/tree/522c1faf18ca6185ee07525718a64a9bd31121f4) · [Dvergr](https://github.com/replikativ/dvergr/tree/baf15e13b0d4469541de490840410b5e39d133eb) · [Datahike](https://github.com/replikativ/datahike/tree/ee3e066c2c304b77b9f3d26bf2411aa61a45c3f8)

The kit contains LawScape material and JSON results. Third-party software is resolved separately under its own terms. See LICENSE for LawScape. No third-party binaries, participant accounts, models or game saves are included.
