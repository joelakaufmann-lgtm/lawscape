# LawScape Online — operator runbook

LawScape's online mode is one Cloudflare Worker (`server/worker.mjs`) that serves the
static build from `./dist`, the account API under `/api/*`, and the shared-floor
presence socket at `/ws`. It runs on the Workers **Free** plan. The SQLite-backed Durable Objects store
one `Account` per player e-mail and a shared `FirmRoom` named `main`.
The legacy `Holmes` binding remains in place. There are no D1 databases, KV stores or queues.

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

## Ray’s Regulatory Room

Players can open the [Global AI Regulation Tracker](https://www.techieray.com/GlobalAIRegulationTracker)
and [sign in or create an account](https://www.techieray.com/subscription/portal)
directly. TechieRay lists three daily AI questions on its website for free
accounts. [API keys come with eligible plans](https://www.techieray.com/pricing).
Each in-game online search requires the player's key. There is no shared key,
automatic subscription, public widget or anonymous fallback. Set
`TECHIERAY_ENABLED=0` to turn off in-game requests.

The authenticated `GET /api/regulatory` checks the current room and returns
the remaining allowance. A same-origin JSON POST carries the key, one jurisdiction
and a preset topic. The Worker forwards the key as a bearer token to the
[techieray MCP server](https://www.techieray.com/integrations) at
`https://mcp.techieray.com/mcp` and calls `search_regulations` once. It sends
no LawScape account or player identity. The browser clears the masked field
when the panel closes. The application does not persist the key, log the
request body or forward provider errors. Keep request bodies and authorization
headers out of external telemetry.

The account object receives a random reservation ID. It reserves one of three
lookups per UTC day, remembers the balance across character changes and
releases failed requests. Abandoned reservations expire after 30 seconds.
The provider may meter requests independently. A successful lookup returns
up to five linked titles to the requesting player. Nothing goes to firm chat.

A free response can contain real titles. The Worker requires affirmative
plan or paid-result fields and refuses to show anonymous responses. This
checks access for the submitted key. It cannot establish that the provider's
subscriber email matches the player's firm login. An empty result without a
plan indicator is treated as unverified. Recheck with a personal test plan
if the provider changes the response format. See [TechieRay’s terms](https://www.techieray.com/CommercialTermsOfService)
for plan-specific usage.

The background map uses [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
boundaries. Its moving paths and ticker are a game simulation independent
of the provider. The offline study guides remain local.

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
- Each submitted Justice question uses one Worker request. A successful
  exchange produces one WebSocket message per connected player. All live
  questions count toward the model allowance, including suggested ones.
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
  minutes and the top 50 filers kept). The room retains no chat history. Players can download chat locally.
  The registry uses `licenses`, `visitor_signatures` and `audits`, described below.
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
- The legacy v2 Durable Object remains inert for migration compatibility.
  Old chambers mail is excluded from the interface and firm chat.
- Nothing is written to KV, D1 or R2. E-mails never reach other players: each player is
  identified to the room by `pid`, the first 12 hex characters of SHA-256(email).

## Kids’ Court adult review

The same private, scripted exercise runs on either site. The operator shares
an invitation only with trusted adult testers. A fresh adult declaration is
required each time. The code is a bearer credential. Possession and a declaration
cannot independently verify age. Keep the code private. No child use is authorized.

The browser decrypts the review packet in memory using Web Crypto. There is no
witness endpoint, AI request or multiplayer witness event. The normal firm
connection and hosting infrastructure remain active when playing online.
A stop clears the script and offers no return to the same session.

The operator keeps the editable script and invitation outside Git and dist in
the ignored local operator directory. Run `node scripts/seal-court.mjs` to
reseal after editing. For a new invitation, first archive the old one securely,
then run `node scripts/seal-court.mjs --issue` and rebuild. Previously distributed
copies can still open with their original invitation. CI uses the sealed packet.

## Shared practice hearings

Each firm can host one Moneybags exercise at the District Court and one Vega
argument at the Supreme Court at a time. Two counsel seats and eight gallery
seats are available per case. Joining requires entering the correct courtroom.
The firm server checks the session, case version, role, location, turn and
revision. It stores the scripted choices, current stage, time and participant
IDs. Draft answers and the Characters met journal are absent from the hearing.
The server sends the current record only to participants. No microphone is used.

An advocate can stand in for an empty seat using scripted counsel. Disconnects
reserve counsel seats for 30 seconds. Cases expire after 20 minutes without a
move or when the last advocate leaves. Refresh clients on version mismatch.
The recorded gallery and private practice remain separate.

Court protocol 2 stores the draw, screening decisions and alternate order in
the room. Walk-in observers get seat IDs for rendering without the evidence
record. Counsel can request a ruling while the case is being called. The host
can rehearse a late conflict after testimony starts. Revision checks prevent
duplicate promotions. Votes are derived from the identical closed case on each
client. A replacement restarts playback with the same chair questions.

## Live simulated oral argument

One attorney can host an Ask Supreme Court argument in the Supreme Court
courtroom. It shares the room with the recorded hearing and Vega, so only
one of those sessions can run there at a time. Up to nine other players can
choose **Watch live**. Each receives a gallery seat. All firm members can
see the case and participant list. Only the host and seated watchers receive
the submitted answers. Drafts stay in counsel’s browser.

The firm checks session ID, socket, location, role and turn number. It
accepts up to 240 turns of 1,200 characters each. A single `live_moot`
row holds the active argument through Worker hibernation. The room deletes
it when counsel leaves, disconnects or goes 20 minutes without submitting.
Submitted answers stay out of account saves and chat. Each browser uses the
same versioned case materials to reconstruct the hearing. Audio playback,
captions and camera controls run on each device.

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

### Professor Jev and Derek Balam

The same secret enables **Ask Jev** in the Law School and at the Supreme Court.
The authenticated Worker accepts a same-origin JSON POST at `/api/ask-npc`
with a role (`professor` or `balam`) and a question of up to 360 characters.
Use only fictional prompts. TypeSafe receives the question and the speaker’s
written lesson options. The Worker stores a separate per-identity counter
for this route, with a 1.5-second cooldown and 30 calls per UTC day shared
across the two guides. No question enters the game save or shared chat.

The Worker accepts only a listed topic key. A confidence below 0.65 or
an out-of-scope question prompts clarification. That cutoff is an initial
tuning choice. An outage falls back to local topic search. The browser
uses [the shared lessons](../js/data/npc-lessons.js) and the selected state’s
[rule shelf](../js/data/rules.js) and [Ethics Check source](../js/data/ethics-atlas.js).
Topic buttons are local on every platform. Static solo copies use local search.
The Justice profile route and its quota remain separate.

### Production key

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

The State Bar has six ceremonial flags by the shelves and seven state and
provincial flags at the window. **Visitor ledger** shows five reported states
for the four confirmed multiplayer visitors, independent of credentials.
The build contains only the aggregate number and list of jurisdictions.

**Signed visits** is a separate opt-in record. The game keeps an approval ID in
`visitor_signatures` for each opt-in and publishes only the distinct area
names. To sign, a player needs a current approval, a saved character at the
State Bar and a connected attorney in the same room. The server checks all
three. Removing an entry, withdrawing an application, revocation and expiry
clear the corresponding signature. Another active signature can keep that
jurisdiction on display. Name tags have their own separate visibility setting.

No private contact list is imported by the build.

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

The fourteen robots and sixteen Great Hall guides share **one Anthropic API key**.
Every submission sends question text, including editable starters. The
Worker requires `share: "firm"` and rejects legacy suggestion indices.
Without the key, players can use guided conversations, read the opinions
and convene the scripted jury. Chief Justice Roberts uses `claude-fable-5-2`
for live answers and the jury discussion. The other robots use
`JUSTICES_MODEL`, which defaults to `claude-opus-5-5`.

Each Great Hall guide uses `claude-opus-5-5` to create a brief reading profile
and a reply in one request. The prompt draws on the selected former Chief
Justice’s Ask Supreme Court 0.3.1 skill and authored passages. The service
checks the selected IDs and supplies quotations and links. Jay’s profile is
preliminary. Rutledge has only one eligible writing, so the guide limits the
discussion to attribution. Guided conversations use local case exercises.
Players can ask a bust throughout the sol in `great_hall`.

After *Mars v. Moneybags*, **Ask the Chief** calls `POST /api/jury`.
The Worker checks the account, court presence and question allowance. In
private practice it replays the player’s move IDs. For shared hearings the
room checks the host and uses the closed record. The model receives the
fictional exhibits, trial judge’s prompt, focus and scripted juror replies.
It orders four issues for nine voters and asks counsel one closing
question. No player text, chat or identity enters that request. The game
determines the jurors’ responses and findings. Only participants receive
the shared discussion. Testing new evidence is local to each viewer.

The [AI debate](PLAYING.md#three-players-at-the-ai-debate) runs from a
shared script without a provider call or quota charge. The first player to
join hosts. The room keeps the turn, join order and each pending ballot in
the participants’ socket attachments. Each participant sees their own
selection and the number of votes cast. At reveal, the server replaces
individual ballots with totals. Leaving the session, changing rooms or
disconnecting releases a player’s place. The final departure clears the debate.

**Listen** uses the player’s browser speech engine, which may process
speech online. The game sends no voice stream over the firm connection.
Only the asker can request playback of their latest Justice reply.

### Turn on live questions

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
   **Ask a question**. Send a short case question to try a live request. Check its
   source and the provider's usage dashboard. Players never enter a key.

Keep the key out of Git, the browser, chat and `wrangler.jsonc`. To test locally,
use the gitignored `.dev.vars` at the project root, following
[.dev.vars.example](../.dev.vars.example). Set `JUSTICES_STUB=1` for a free
test reply or set `JUSTICES_API_KEY` and leave `JUSTICES_STUB` unset for real
questions. Restart `npm run online:dev`. The test reply requires local dev
identity with an empty Access audience. Run `npm run online:smoke` against
the local stub to check the sender, a courtroom observer and an attorney in a different room.

### Limits and source coverage

- Set `JUSTICES_ENABLED` to `"0"` and redeploy to suspend live replies. All
  questions share a daily allowance of 10 per player and 100 per firm, reset
  at midnight UTC. One request per player and three firm-wide can run at once.
  Cancellation or provider failure after dispatch still consumes a request.
  Each request allows one 20-second model call. The default models have a budget of
  1,800 output tokens for a Justice reply or 2,300 for the jury moderator.
- The same-origin `POST /api/ask-justice` requires Access, an active character
  and a connected player. The saved location and socket must agree. At recess,
  four robots stay on the floor, three visit `supreme_chambers` and two rotate
  through `great_hall`, `law_library`, `steakhouse`, `law_school`, `street`
  and `registry`. The rotation continues hourly after the final sitting.
  Ginsburg, Scalia, Kennedy, Breyer and Stevens stay in the District Court’s
  `judges_chambers` all day. A `recess` message can bring all nine sitting robots
  to the requester’s courtroom until the next rotation or departure. The
  override stays on the socket and cannot interrupt another player’s session.
  The server checks the Justice’s location again before publication.
- Anthropic receives up to 500 characters of question text, the selected skill
  materials and that Justice’s evidence. A follow-up includes the preceding
  question and its selected passage ID. The browser clears context on close.
  Identity and other game data stay out of the prompt. The reply carries
  `Cache-Control: no-store`. FirmRoom sends the speaker, question, answer and
  citations to every joined player. Unsupported replies and clerk search
  results and reading profiles stay with the asker. The game keeps no server
  transcript. Players can download the latest 60 chat lines or the completed
  turns of their open Justice conversation to their device. The quota table
  holds only hashed player and request IDs, UTC day and expiry through the
  following UTC day.
- [Ask Supreme Court](https://github.com/joelakaufmann-lgtm/ask-supreme-court/tree/50a94d006caa8217a0ed4696da6654c2945d0efa)
  supplies nine individual skill checklists, profile findings and 54 writings
  through June 2025. [Local profiles](../content/justices) cover Ginsburg,
  Scalia, Kennedy, Breyer and Stevens with five writings each. The Kennedy,
  Breyer and Stevens profiles draw on the [associate justice research](https://github.com/joelakaufmann-lgtm/ask-supreme-court/tree/27944c24b650f462e51d775b497765f3a7ce9f33/research/associates).
  The Worker inserts the selected profile’s reasoning instructions into a
  first-person simulation prompt.
  The model selects up to three passage IDs from that author’s record. The
  game supplies exact quotations, case names, opinion roles and pages from
  93 passages across 79 writings in 56 cases. Verify the model’s interpretation
  against the linked pages before relying on it.
- The [former Chiefs](../server/chief-profiles.mjs) have a separate bank of
  75 writings. To refresh, use [Ask Supreme Court 0.3.1](https://github.com/joelakaufmann-lgtm/ask-supreme-court/tree/27944c24b650f462e51d775b497765f3a7ce9f33)
  and run its `tools/chief_sources.py` and `tools/verify_chiefs.py` checks.
  Download the flat [Federal Judicial Center directory](https://www.fjc.gov/node/7436),
  then run `python3 scripts/import-justice-library.py /path/to/judges.csv ../ask-supreme-court`.
  Check the import and test with `node --test tests/justice-library.test.mjs`.
- To verify the robot bank, run
  `node scripts/build-justice-sources.mjs ../ask-supreme-court --check --reports=/path/to/reports`
  with the pinned sibling checkout, Python 3 and Poppler’s `pdftotext`. For each
  entry in [writings.json](../content/justices/writings.json), save the GovInfo
  PDF from `https://www.govinfo.gov/content/pkg/USREPORTS-VOLUME/pdf/USREPORTS-REPORT.pdf`
  under its `id` plus `.pdf`. For example, save report 518-515 as `virginia.pdf`.
  Omitting `--reports` skips historical PDF checks. Omit `--check` after review to
  regenerate [the Worker bank](../server/justice-bank.mjs). Normal builds use
  the checked-in bank.

### Optional CourtListener searches

For shared software, [check Free Law Project’s access terms](https://free.law/membership/allowed-api-usage/)
and arrange coverage for the deployment. Keep personal research credentials
and other organizations’ tokens separate from the game.

Use a [CourtListener service API token](https://wiki.free.law/c/courtlistener/help/api/mcp/machine-to-machine-m2m-access-with-api-tokens)
in `COURTLISTENER_API_TOKEN` or the existing OAuth secret
`COURTLISTENER_MCP_TOKEN`. If both exist, the service token takes precedence.
For local development, set the variable in the gitignored `.dev.vars`.
For a live Worker use `npx wrangler secret put COURTLISTENER_API_TOKEN`.
Keep these credentials out of the browser and committed files. The
`courtListener` flag on `/health` reports configuration only.

**Nora and Mateo** use private, authenticated `POST /api/ask-clerk`.
The player’s question is matched to 11 cited cases in the browser.
Only pressing Search submits the reviewed terms and scope. The Worker
allows 1–12 terms (100 characters), a recognized clerk and either all courts
or the U.S. Supreme Court. It sends one read-only MCP opinion search
with an 8.5-second deadline. Up to three results include the caption, filing
date, link and any available court, citation and excerpt. These search
leads stay out of the game save, chat and justice history. Both clerks
share a 20-search daily limit per Access identity, a 1.5-second cooldown
and a midnight UTC reset. A failure still permits direct website searches.
Static solo builds provide the local notes and website link.

**Justice referrals** use a separate path. A partial answer points to a law
clerk who can run one Supreme Court opinion search with 2–8 model-selected keywords.
The search has a four-second deadline and returns up to three links to the
asker for independent review. Search results never become attributed quotes.
The Worker does not refresh OAuth tokens. If credentials expire or search
fails, the player still gets a CourtListener link and the available analysis.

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
