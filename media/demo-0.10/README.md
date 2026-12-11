# LawScape 0.10 — 30-second "what's new" demo

Final delivery: `../lawscape-0.10-demo-30s.mp4` (1920 × 1080, 30 fps, H.264 + stereo AAC, exactly 30 s, 900 frames). Poster: `../lawscape-0.10-demo-30s-poster.jpg`.

| Time | Beat |
| --- | --- |
| 0.0–3.2 | Title over Juris Avenue at dusk: "Version 0.10. The biggest update yet." |
| 3.2–6.0 | Juris Avenue rebuilt: pan past the tower, The Tudor, the courthouse and The Sidebar. |
| 6.0–8.4 | The street is alive: driverless traffic stops at the crosswalk; the park. |
| 8.4–11.4 | Real light, real zoom: the main office from 78% to 200%. |
| 11.4–13.8 | An original score: the Settings panel and the seven themes. |
| 13.8–16.0 | Linda's office: the zen garden mini-game and the walking treadmill. |
| 16.0–17.8 | Jim's office: the conflicted file cabinet. |
| 17.8–21.2 | The online firm: room chat, named desks, the firm board. |
| 21.2–24.4 | The Tudor: ring a neighbour's bell, then the visit. |
| 24.4–27.2 | Justice Holmes: a question at the bench, mail from chambers. |
| 27.2–30.0 | End card. |

## Provenance

- World footage is drawn live by the game's own renderer, zones, props, actors and traffic (`js/engine/renderer.js`, `js/world/zones.js`, `js/entities/`). The other attorneys, their chat lines, desk names and board entries in the film are staged demo data drawn with the game's real name tags and speech bubbles.
- UI panels are real captures of the 0.10.0 local build (`captures/`): solo screens from a synthetic save, online screens from four throwaway attorneys on a local `wrangler dev` with dev identities and a throwaway `--persist-to` directory. No personal save and no deployed data were read.
- Justice Holmes ran in local stub mode (`HOLMES_STUB=1`), so the film shows the bench panel and the Chambers row in BarMail but never the text of a ruling.
- The soundtrack is rendered from `js/audio/music.js` itself (themes and sound effects) on an OfflineAudioContext; see `score.mjs`. The module is patched in memory only.
- The game source was not changed.

## Rebuild

`npm run build`, then `npx wrangler dev --port 8788 --persist-to <scratch dir>` in another shell, then from this folder:
`node capture.mjs && node build-film.mjs && node render.mjs && node score.mjs && node master.mjs`.
`film.html` is assembled from `film.head.js`, `film.shared.js`, `film.scenes.js` and `film.scenes2.js`; `node render.mjs --stills 4,12.6` writes review frames to `qa/`. The scripts reference this workstation's Playwright runtime and headless Chromium (paths at the top of `lib.mjs`, `render.mjs`, `score.mjs`).
