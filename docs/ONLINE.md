# LawScape Online — operator runbook

LawScape's online mode is one Cloudflare Worker (`server/worker.mjs`) that serves the
static build from `./dist`, the account API under `/api/*`, and the shared-floor
presence socket at `/ws`. It runs on the Workers **Free** plan: two SQLite-backed
Durable Object classes (`Account`, one per player e-mail; `FirmRoom`, one shared room
named `main`) and no D1, KV or queues.

Identity is Cloudflare Access with the **One-time PIN** login method: players type their
e-mail, receive a code, and Access issues a JWT that the Worker verifies itself. Only
e-mails you put on the Access policy can play online.

## Prerequisites

- Node 22+, `npm install` (pins `wrangler` and `jose` as devDependencies).
- A Cloudflare account with Workers enabled (Free plan is fine) and Zero Trust enabled
  (the free tier covers up to 50 users).
- `npx wrangler login` on the machine that deploys.
- A hostname for the Worker: either the `workers.dev` subdomain or a custom domain /
  route on a zone in the same account. Access applications attach to hostnames, so a
  `workers.dev` hostname works but Access must be able to proxy it (set the application
  domain to the exact `*.workers.dev` host).

## Access application setup

1. Zero Trust → **Settings → Authentication → Login methods**: add **One-time PIN**.
   Note the **team domain** (`<team>.cloudflareaccess.com`).
2. Zero Trust → **Access → Applications → Add an application → Self-hosted**.
   - Name: `LawScape`.
   - Session duration: **24 hours**.
   - Public hostname / domains: add **two** entries for the same host —
     `<host>` with path `api` and `<host>` with path `ws`. Do **not** use the
     worker-level ("Workers") Access integration and do not protect the whole hostname:
     the static site must stay public, and worker-level Access rejects WebSocket
     upgrades with 403.
   - Identity providers: One-time PIN only.
3. Add an **Allow** policy: Include → **Emails** → the invited players' addresses
   (or **Emails ending in** a domain you control).
4. Save, open the application's **Overview** and copy the **Application Audience (AUD)
   Tag**.
5. Configure the Worker:
   - `wrangler.jsonc` → `vars.ACCESS_TEAM_DOMAIN = "<team>.cloudflareaccess.com"`.
   - `vars.ACCESS_AUD = "<aud tag>"` in `wrangler.jsonc`. The AUD tag is not a secret
     (it appears in every Access login URL), and keeping it in the repo means a plain
     redeploy reproduces production. The dev bypass is disabled the moment
     `ACCESS_AUD` is non-empty, which is why `.dev.vars` blanks it for local runs.
6. Optional: Access → Applications → LawScape → **Settings → Cookies**: enable
   *HTTP Only* and *Binding cookie*. Leave *SameSite* at Lax so the `CF_Authorization`
   cookie is sent on the WebSocket upgrade (browsers cannot add headers to upgrades, so
   the Worker falls back from the `Cf-Access-Jwt-Assertion` header to that cookie).

The Worker verifies every `/api/*` and `/ws` request with
`jwtVerify(token, <team>/cdn-cgi/access/certs, { issuer, audience })` and uses the
lower-cased `email` claim as the player's identity. `/health` is public (it sits outside
the two Access paths so the title screen can detect the server before login; `/api/health`
answers the same for local tooling);
`/api/login` just redirects to `/game?online=1` after Access has done its job; `/api/logout`
redirects to `/cdn-cgi/access/logout`.

## Local development

```
cp .dev.vars.example .dev.vars      # DEV_IDENTITY_EMAIL=dev@example.com
npm run online:dev                  # builds ./dist, then `wrangler dev` on http://localhost:8787
```

`.dev.vars` sets `ACCESS_AUD=` (empty), which overrides the production value from
`wrangler.jsonc` for `wrangler dev` only. With `ACCESS_AUD` empty and `DEV_IDENTITY_EMAIL` set, requests to `localhost`,
`127.0.0.1` or `[::1]` are treated as that player with no login. `?dev_email=` on any
`/api/*` or `/ws` URL overrides the identity so several players can be simulated:

```
curl 'http://localhost:8787/api/me?dev_email=alice@example.com'
npm run online:smoke                # tests/online-smoke.mjs against the dev server
```

The bypass is never active for a non-loopback hostname or once `ACCESS_AUD` is set, and
`scripts/check-online.mjs` fails if `DEV_IDENTITY_EMAIL` appears in `wrangler.jsonc`.
Local Durable Object state lives under `.wrangler/` (gitignored); delete it to reset.

## Deploy gate

`npm run online:deploy` runs, in order: `npm run build`, `npm test`, `npm run release:check`,
`npm run online:check` (dry-run bundle, secrets hygiene, 3 MB size budget) and finally
`wrangler deploy`. Only deploy from a clean, up-to-date `main` after review approval;
CI never deploys (the `online-check` job only runs the dry run).

If `online:check` says the dry run needs Cloudflare credentials, run `npx wrangler login`
(or export `CLOUDFLARE_API_TOKEN`). In CI without a token the step prints the message
and passes, because there is nothing it can validate.

## Rollback

`npx wrangler deployments list` shows recent versions; `npx wrangler rollback` (optionally
with a version id) restores a previous one. Durable Object storage is not rolled back:
the `v1` and `v2` migrations only create classes, and account documents are
forward-compatible (`normalizeSave` fills missing fields). The `v2` `Holmes` class is
additive and safe to leave in place. Never delete a class in a migration without
exporting the accounts first.

## Free-plan quotas to keep in mind

- 100,000 Worker requests/day and 10 ms CPU per request; the Worker does one or two
  Durable Object calls per API request.
- Durable Objects (SQLite): 100,000 requests/day, 5 GB storage, 13,000 rows read and
  1,000 rows written per day are free-tier *line items* — a document write is a single
  row, and the ledger adds one row per action (trimmed to 200 per client).
- WebSocket messages count as requests at 20:1 for incoming messages; the hibernation
  ping/pong pair is answered without waking the object and is not billed as a request.
- A question to Justice Holmes is one Worker request and two Durable Object requests to
  queue it, then one alarm in the Holmes object that makes the outbound model call and two
  more Durable Object requests (the ruling into the player's account, a notice to the
  room). The 10 to 40 s wait for the model is wall-clock, not CPU time.
- A chat line is one incoming WebSocket message and one outgoing message per attorney in
  the same room. Chat is limited to 5 lines per 10 s per connection and 200 characters.
- A deposition at the conference table sends `scene` messages: up to six timed lines
  (900 characters in all) spoken by the sender or by a character of that room, relayed
  to everyone else in the room. Twelve scenes per 10 s per connection; the sender draws
  its own copy locally. The rules and rewards themselves are account actions, and the
  Account object reports each attorney's deposition figures (objections caught, clean
  questions, calls, runs) to the Firm Room with the billable board, where `/api/board`
  returns them as `depo` for the hall of fame and the conference-room wall board.
- The LQ Globe panel in LQ HQ frames a public GitHub Pages site in an iframe. LawScape
  sends it nothing (no referrer, no identity); its discovery progress lives in that site's own
  storage, so it is per browser and not part of the account.
- A Paper Stack round is two account actions: `arcade_round` returns the seed, and
  `paperstack_result` sends the input log (at most 32 KB), which the Account object
  replays to verify the score before paying.
- Workers Static Assets are free and unlimited; keep `dist/` under the 25 MiB per-file
  limit (`release:check` already guards the package).

## What is persisted (and what is not)

- **Account DO** (`idFromName(email)`): `doc` = `{ v, email, createdAt, character, session.lastSeq, runs }`
  plus the SQLite `ledger(client_id, seq, response, at)` idempotency table. Characters are
  the same documents the solo game keeps in `localStorage`, mutated only through
  `js/actions.js`. Finished runs are appended to `runs`. A painting purchase
  records a validated `pendingPainting` order before contacting the firm.
  On restart the account finishes that order first. The account saves the
  outcome, balance and replay receipt together and clears the pending order.
- **FirmRoom DO** (`main`): presence is not stored. It lives in each socket's attachment and is
  rebuilt from `ctx.getWebSockets()`; a restart empties the room and clients re-join.
  The original tables include `units(unit, pid, name, home, at)`, the register of
  who holds which of the ten apartments (assigned on first connect; a unit is reassigned
  only when the building is full and its tenant has been away 30 days), and
  `board(run_id, pid, name, minutes, cases, ended, at, paperstack, paperstack_lines)`, the
  firm's billable-hours board and Paper Stack best scores (one row per run; the top 200 by
  minutes and the top 50 filers kept). Chat and scenes are never stored.
  The registry uses two additional tables, `licenses` and `audits`, described below.
  The `paintings` table stores one row per sold ID and the account hash of
  its sole owner. Changing attorneys leaves the collection in storage.
  Room snapshots and sale notices share sold IDs only. A guest receives
  the host’s three display positions on admission and when the wall changes.
  Test purchases consume inventory too. Use a separate local Wrangler
  `--persist-to` directory and run
  `LAWSCAPE_PAINTING_TEST_URL=http://127.0.0.1:8787 node tests/online-paintings-smoke.mjs`
  with the development identity enabled.
  The broadcast `seq` is carried in attachments so it survives hibernation but restarts
  reset it — clients treat a smaller `seq` after a `snapshot` as a new epoch.
- **Holmes DO** (`main`): `usage(day, email, count, at)` per UTC day,
  `transcript(email, turns, at)` with each player's last three exchanges, and
  `pending(id, email, question, context, at)`, the questions under advisement (a row lives
  only until the alarm has answered it). The ruling itself is written into the player's
  Account document as `character.holmesMail` (latest 20), through an internal route that
  no browser action can reach. See
  [Justice Holmes at the bench](#justice-holmes-at-the-bench-anthropic-api).
- Nothing is written to KV, D1 or R2. E-mails never reach other players: each player is
  identified to the room by `pid`, the first 12 hex characters of SHA-256(email).

## Optional Jev name suggestions

In the project directory, run `npm run jev:setup` in an interactive terminal.
Paste a [TypeSafe API key](https://console.typesafe.ai/keys)
at the hidden prompt and press Enter. An empty response cancels. The helper
saves `TYPESAFE_API_KEY` in the gitignored `.dev.vars` with owner-only access.
Start or restart `npm run online:dev`. Choose **Let Jev pick your name** during
character creation. **Chosen by Jev** confirms a successful call.

The authenticated Worker sends six fictional names to the
[Jev choice model](https://docs.typesafe.ai/primitives/choice). Only a name
from that list can be returned. Names, emails and license details from players
stay outside the prompt. The Worker allows 12 requests per identity per UTC
day and a minimum gap of 1.5 seconds. Static builds and unsuccessful requests
use the local name generator.

For a production release, store the key as a [Worker secret](https://developers.cloudflare.com/workers/configuration/secrets/)
named `TYPESAFE_API_KEY`. The interactive command `npx wrangler secret put TYPESAFE_API_KEY`
updates the deployed Worker immediately. Keep credentials out of client files,
repository configuration and command arguments.

## State Bar of Mars

Intake is off until the operator sets **REGISTRY_ADMIN_EMAIL** to a single
trusted Cloudflare Access identity. Use an environment secret in the Worker
and a synthetic account in a local test firm. The administrator cannot
approve their own license. Check the public register for current eligibility,
then independently verify control of a contact channel linked to that record.
Never rely on a bar number alone. Request clarification or decline if needed.

A signed-in attorney can submit a private application from **Attorney registry
→ Verify a license** with a name, jurisdiction, official register link or
reference and consent. The server uses the signed-in email. For applications
received by email, the reviewer can open a request on the matching account
after confirming consent. Use **My jurisdictions and reviews → Developer review
desk** to review the evidence. Decide each jurisdiction separately and keep
sensitive details out of the decision note. Expiry of in-game data has no
effect on the developer’s email.

Approved licenses contribute anonymous flag codes to both courts. Withdrawal,
revocation and expiry remove a jurisdiction once its last approval ends.
The three founding national flags remain. Publishing a name tag is optional.

The active license table clears those three fields upon decision, withdrawal
or 30 days after submission. An alarm handles expiry even in an empty room.
Annual rechecks require a new request after expiry. Status, dates, a short
decision note and the account digest remain until replaced. Operator backups
may retain earlier data according to the configured retention period.

The account digest identifies the reviewer across character runs. Flair is
off by default for each jurisdiction. Only approved, opted-in labels enter
nameplates, the roster and presence messages. The server checks authorization
and question revision on each fetch and submission. Reviews contain the
question ID, revision, decision, dates, reason and citation. Keep these as
editorial history. Exclude personal information, client material and player
answers. An accepted suggestion still needs a source edit, independent review,
tests and a release. Changing a question or its local source changes its
revision and sends earlier reviews back for recheck. General MPRE, fictional
and unmatched questions stay outside the queue.

## The shared sol

The first connection initializes the shared clock at 6 AM. The firm stores
its epoch, starting sol number and weather offset. Elapsed time comes from
the server clock and continues between sessions, even when the firm is empty.
A mean Martian solar day lasts 88,775,244 milliseconds. One local minute
lasts 61.649475 real seconds.

Rest is voluntary. Using your own bed can restore Ethics once per sol.
Staying up never moves an attorney, interrupts a deposition or costs gold
or Ethics. Billable study time and real-time cooldowns stay independent.

Start the full recording of **Learning Resources v. Trump** at the Great Hall
Information Desk. The courtroom shares a single performance and assigns
adjacent gallery seats to newcomers. Everyone hears the same point in the
recording. A player can leave without interrupting the other listeners.

Numbered apartment assignments also control desk access. A tenant of 3B
works at B3 even after leaving and reconnecting. The existing 30-day
inactivity rule applies to both. Private suite residents can access BarMail
at the reading table on the Associates’ Floor.

The LQ HQ preview opens all three upper floors from the lobby elevator.
The account and presence services both check the elevator route. A saved
upstairs location also permits a reconnect to that floor. Before switching
off preview access, connect verified LegalQuants membership to both checks.
A firm invitation alone does not establish membership.

Visitor chairs in Linda’s office, the barber bench and the LQ conference
table use room presence. The room checks that the seat exists, is free
and is within reach. Standing, walking away, leaving or disconnecting
frees it for another player.

Classroom turns and chat use live room presence. The server sends spectators
only the introduced exhibit IDs and the public table state.

## Inviting and removing players

- Invite: add the e-mail to the Access policy (Zero Trust → Access → Applications →
  LawScape → Policies → Allow → Emails). The player opens `<host>/api/login`, enters the
  e-mail, pastes the PIN and lands on `/game?online=1`.
- Remove: delete the e-mail from the policy and, if you want them out immediately,
  Zero Trust → **My Team → Users → Revoke** (their session cookie stops verifying). Their
  Account DO stays in place; to wipe it, deploy a one-off handler or use
  `npx wrangler durable-objects` tooling — there is no admin endpoint on purpose.
- Capacity: `LIMITS.roomCapacity` (10) distinct players can be on the floor at once; the
  eleventh socket is closed with code 4003.

## Ask the Justices

All nine courtroom robots share **one Anthropic API key** for original questions.
The 54 built-in exchanges, including 18 AI scenarios, run in the browser.
They stay available in solo play, on GitHub Pages and with the Worker key unset.
The separate Justice Holmes feature keeps its own key, allowance and BarMail.

### Turn on custom questions

1. Deploy the game and Worker containing this feature using the [deploy gate](#deploy-gate).
2. In Cloudflare, go to **Workers & Pages → lawscape → Settings → Variables and Secrets
   → Add**. Choose **Secret**, name it `JUSTICES_API_KEY`, paste the Anthropic
   API key as the value and select **Deploy**. One secret covers the whole firm.
   The [Workers secrets guide](https://developers.cloudflare.com/workers/configuration/secrets/)
   also describes the CLI option, `npx wrangler secret put JUSTICES_API_KEY`.
   That command prompts privately and deploys a new Worker version immediately.
   It does not upload local source changes.
3. Reload the firm. Confirm `/health` reports `justices: true`. This checks
   configuration only. Sign in, approach a Justice at recess and select
   **Ask a question**. Edit the suggested text to try a live request. Check its
   source and the provider's usage dashboard. Players never enter a key.

Keep the key out of Git, the browser, chat and `wrangler.jsonc`. To test locally,
use the gitignored `.dev.vars` at the project root, following
[.dev.vars.example](../.dev.vars.example). Set `JUSTICES_STUB=1` for a free
test reply or set `JUSTICES_API_KEY` and leave `JUSTICES_STUB` unset for real
questions. Restart `npm run online:dev`. The test reply requires local dev
identity with an empty Access audience. Run `npm run online:smoke` against
the local stubs to check two-player privacy. Leave Holmes in stub mode for that test.

### Limits and source coverage

- Set `JUSTICES_ENABLED` to `"0"` in [wrangler.jsonc](../wrangler.jsonc)
  and redeploy to suspend generated answers. The defaults allow 10 custom
  requests per player and 100 firm-wide per UTC day across all seats. One
  request per player and two firm-wide can run at once. A dispatched request
  counts even if the player cancels or the provider fails. The Worker makes
  one call with a 20-second deadline and a 400-token output limit. Set a
  provider spending limit appropriate for the firm.
- The same-origin `POST /api/ask-justice` requires Access, an active character
  and a connected player in the courtroom during recess. The Worker sends
  the question (up to 500 characters) and the selected Justice's study materials
  to Anthropic. Prior turns, identity and game state stay out of the prompt.
  Answers return to that browser with `Cache-Control: no-store`. FirmRoom
  records hashed player and request IDs, UTC day and slot expiry in
  `justice_asks`. Each reservation discards entries older than the previous
  UTC day. LawScape saves no transcript.
- [Ask Supreme Court](https://github.com/joelakaufmann-lgtm/ask-supreme-court/tree/50a94d006caa8217a0ed4696da6654c2945d0efa)
  supplies 54 authored writings in 33 decisions, through June 2025. The Worker
  provides the selected Justice's scopes and excerpts to the model, which
  chooses a passage ID and supplies the explanation. The game inserts the
  actual quotation, opinion type and page link from verified records.
  A verified quotation does not guarantee the model's interpretation.
  Review sample responses before a broad rollout.
- To recheck sources, run `node scripts/build-justice-sources.mjs ../ask-supreme-court --check`
  with the pinned sibling checkout, Python 3 and Poppler's `pdftotext`. The
  script checks authorship, PDF hashes, pages and all 63 passages. Run without
  `--check` to rebuild [the Worker bank](../server/justice-bank.mjs) after review.
  Regular builds use local data and require no checkout or credentials.

## Justice Holmes at the bench (Anthropic API)

The courtroom's AI judge wakes only when the Worker holds an Anthropic API key. Solo play
(GitHub Pages, `file://`) never calls any model, and the key never leaves the Worker: the
browser sends the question text, the `Holmes` Durable Object decides every quota and makes
the one outbound call. The bench answers questions; it never grades, rewards or changes
Ethics.

1. Create a key at console.anthropic.com. A workspace of its own with a monthly spend
   limit is the safest home for it. Store it as a Worker secret:

   ```sh
   npx wrangler secret put ANTHROPIC_API_KEY
   ```

   Secrets survive redeploys. `/health` reports `"holmes": true` once the key is set and
   players see the judge awake on their next visit. To put the judge back to sleep without
   a deploy: `npx wrangler secret delete ANTHROPIC_API_KEY` (the client falls back to the
   scripted "court not in session" dialog). If `wrangler tail` shows
   `holmes auth failure`, the key is missing or was rotated.
2. Seats are capped in `wrangler.jsonc` → `vars` and read on every request:

   | Var | Default | Meaning |
   | --- | --- | --- |
   | `HOLMES_DAILY_PER_PLAYER` | 10 | Questions per signed-in player per UTC day |
   | `HOLMES_DAILY_TOTAL` | 100 | Questions for the whole firm per UTC day |
   | `HOLMES_MAX_IN_FLIGHT` | 2 | Questions the bench will hear at the same time (one per player) |
   | `HOLMES_MAX_QUESTION_CHARS` | 500 | Longest question accepted |
   | `HOLMES_MODEL` | `claude-opus-5-5` | Model id sent to the Messages API |
   | `HOLMES_EFFORT` | `medium` | `low`, `medium` or `high` reasoning effort |

   Days roll over at midnight UTC with no alarm: every count is keyed by its day. Answers,
   safety refusals and timeouts count against the quota because tokens may have been
   spent; provider errors before a response do not. Worst-case daily spend is
   `HOLMES_DAILY_TOTAL` questions, each with the ~14k-token persona (cached when two asks
   land within five minutes) and at most 1,024 output tokens. Check current Anthropic
   pricing rather than assuming a number, and keep the workspace spend limit.
3. The `Holmes` Durable Object (`main`, migration `v2`) keeps `usage(day, email, count,
   at)` and the last three exchanges per player in `transcript(email, turns, at)`.
   Yesterday's usage rows are deleted lazily; transcripts older than 48 hours go too. There
   is no admin route; use `npx wrangler durable-objects` tooling if a player asks for their
   rows to be removed.
4. Local development: `HOLMES_STUB=1` in `.dev.vars` answers with a free canned ruling so
   `npm run online:smoke` and local play never spend tokens. Questions starting `!refuse`,
   `!error` and `!slow` simulate those paths. The stub is ignored whenever `ACCESS_AUD` is
   set, so it can never answer in production. Put a real key in `.dev.vars` instead of the
   stub to try the model locally. `npm run online:check` fails if `ANTHROPIC_API_KEY`,
   `sk-ant-` or `HOLMES_STUB` ever appears in `wrangler.jsonc`.
5. The persona (`server/holmes-persona.mjs`) is generated by `npm run holmes:build` (part
   of `prebuild`) from `content/holmes/`: the game frame, the Holmes voice and guardrails,
   and the evidence-based judicial profile. Commit the output. Each ask logs one
   `holmes usage` line with token counts; `cache_read_input_tokens > 0` on a second ask
   confirms the persona is served from the prompt cache.

## Known limitations

- One shared room (`main`). Every zone is a presence space; the apartment hallway has
  one copy per floor and each apartment one copy per unit, carried as `inst` in presence.
  The room is not sharded by jurisdiction or firm.
- Chat is scoped to a room copy, rate limited and sanitized, but not moderated: there is no
  mute, block or report. That is a fit for a small invited group, not a public server.
- The building has ten numbered apartments. Additional accounts receive a private
  suite with no visitor access until a numbered unit becomes available.
- Presence is best-effort: the server validates paths (walkable tiles, no teleporting
  ahead of a 4 tiles/s clock) but does not simulate collisions between players.
- Rate limits are per connection (20 msg/s, burst 40, three strikes in a minute close
  the socket with 4008) and are not persisted across reconnects.
- The idle sweeper runs on a 60 s alarm, so a silent socket may live up to
  `LIMITS.idleMs` + 60 s.
- The account API is strictly sequential per `(clientId, seq)`; a client that loses its
  counter must start a new `clientId`.
- Durable Object restarts drop the room (players re-join automatically) and reset the
  broadcast `seq` epoch.
- Access One-time PIN e-mails come from Cloudflare; there is no custom branding on the
  Free plan.
- The in-game developer desk covers license requests and question audits.
  Use Zero Trust and `wrangler tail` to manage firm access and monitor activity.
