# Robot speech in LawScape

**Listen** uses an English stock voice from the player’s browser. Cast slot and pitch are creative choices. LawScape has no voiceprints or recording clips in its reply synthesizer. The fixed greeting clips use a separate player. The five historical visitors retain their fictional delivery settings.

For the nine Supreme Court robots, the speech settings use aggregate timing from [Ask Supreme Court](https://github.com/joelakaufmann-lgtm/ask-supreme-court) 0.2.0. Run `python3 scripts/voice.py --examples 2` in the parent skill to inspect the figures and transcript labels. The December 14 snapshot covers [21 arguments](https://www.supremecourt.gov/oral_arguments/argument_audio/2026) from October 5 through December 9, 2026. It measures 1,074 of 2,002 question turns, excluding likely presiding calls. Short or uncertain turns are underrepresented.

| Robot | Measured / eligible turns | Cases measured | Median words/min | Middle half | Median across cases | Median gap, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Roberts | 39 / 63 | 12 | 171 | 152–203 | 172 | 370 |
| Thomas | 56 / 121 | 19 | 145 | 128–166 | 142 | 450 |
| Alito | 104 / 184 | 19 | 144 | 120–175 | 144 | 390 |
| Sotomayor | 213 / 354 | 21 | 141 | 125–168 | 145 | 550 |
| Kagan | 124 / 212 | 21 | 167 | 150–187 | 168 | 420 |
| Gorsuch | 92 / 258 | 18 | 178 | 155–203 | 176 | 400 |
| Kavanaugh | 126 / 258 | 20 | 163 | 148–193 | 163 | 370 |
| Barrett | 105 / 208 | 20 | 201 | 178–215 | 199 | 430 |
| Jackson | 215 / 344 | 21 | 168 | 152–188 | 169 | 400 |

`js/audio/justice.js` compresses the pace differences into rates between 0.91 and 1.10. `js/audio/voice.js` inserts an extra 100–280 ms between sentences, allowing for the engine’s own punctuation pauses. These are approximate playback settings. Actual speech varies by browser. The measurements come from the interior of transcript-aligned spans. A quiet gap may reflect microphone conditions or overlapping speakers. They provide no evidence of a person’s state of mind or likely rulings.

For live oral argument, Ask Supreme Court 0.3.1 supplies the questions. Each player hears a bundled **Court audio** clip when available. The other transcript questions and simulated follow-ups use the robot voices. **Replay** and **Voices** act on the listener’s device. Two tabs in one browser can share a speech queue.

The browser may process speech online. Text remains available with voices disabled. The reader receives public questions, selected replies, scripted teaching lines and explicitly requested jury prompts. Student names, typed answers, drafts and other players’ chat messages stay out of it. If a simulated follow-up echoes a typed section citation, the voice says “that provision” in its place.
