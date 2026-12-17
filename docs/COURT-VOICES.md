# Robot speech in LawScape

**Listen** uses an English stock voice from the player’s browser. Cast slot and pitch are creative choices. LawScape has no voiceprints or recording clips in its reply synthesizer. The fixed greeting clips use a separate player. The five visiting judges have fictional delivery settings. Historical busts share a neutral narrator.

For the nine Supreme Court robots, the speech settings use aggregate timing from [Ask Supreme Court](https://github.com/joelakaufmann-lgtm/ask-supreme-court) 0.3.1. Run `python3 scripts/voice.py --examples 2` in the parent skill to inspect the figures and transcript labels. The December 14 snapshot covers [21 arguments](https://www.supremecourt.gov/oral_arguments/argument_audio/2026) from October 5 through December 9, 2026. It measures 1,074 of 2,002 question turns, excluding likely presiding calls. Short or uncertain turns are underrepresented.

| Robot | Measured / eligible turns | Cases measured | Median words/min | Middle half | Median across cases | Without quiet gaps, words/min | Median gap, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Roberts | 39 / 63 | 12 | 171 | 152–203 | 172 | 181 | 370 |
| Thomas | 56 / 121 | 19 | 145 | 128–166 | 142 | 156 | 450 |
| Alito | 104 / 184 | 19 | 144 | 120–175 | 144 | 156 | 390 |
| Sotomayor | 213 / 354 | 21 | 141 | 125–168 | 145 | 171 | 550 |
| Kagan | 124 / 212 | 21 | 167 | 150–187 | 168 | 185 | 420 |
| Gorsuch | 92 / 258 | 18 | 178 | 155–203 | 176 | 189 | 400 |
| Kavanaugh | 126 / 258 | 20 | 163 | 148–193 | 163 | 172 | 370 |
| Barrett | 105 / 208 | 20 | 201 | 178–215 | 199 | 207 | 430 |
| Jackson | 215 / 344 | 21 | 168 | 152–188 | 169 | 183 | 400 |

`js/audio/justice.js` supplies timing to the stock voice cast in `assets/mars/rehearsal/speech.js`. Base rates range from 0.91 to 1.10. A setup moves toward the speaker’s pace without quiet gaps. Questions slow by 2.5%. Longer lines break at clauses when possible. The full sample adds 100–280 ms between sentences at normal speed to supplement the engine’s own punctuation pauses. These are approximate playback settings. Actual speech varies by browser. The measurements come from the interior of transcript-aligned spans. A quiet gap may reflect microphone conditions or overlapping speakers. They provide no evidence of a person’s state of mind or likely rulings.

**Take the lectern** and **From the briefs** play new questions automatically when Character voices are on and the game is unmuted. Clear **Play each new question** to listen on demand. Private drills use only local English speech synthesis and bundled question clips. The full recording still requires **Stream Court audio**. A browser can block autoplay. Choose Play or Read aloud to retry. The written question stays visible.

Both private and live rehearsals use timing from the selected, dated case packet. A speaker without measurements gets a neutral tempo. The two private modes keep player responses in the practice frame. Switching questions or starting dictation cuts off the current reading.

For live oral argument, Ask Supreme Court 0.3.1 supplies the questions. Each player hears a bundled **Court audio** clip when available. The other transcript questions and simulated follow-ups use the robot voices. **Replay** and **Voices** act on the listener’s device. Two tabs in one browser can share a speech queue.

In *Vega*, *Vale* and *Mars v. Moneybags*, scripted exchanges play automatically. Choose **Replay line** to hear a line again. Shared hearings play each new line once on each participant’s device.

Outside the private practice frame, the browser may process speech online. Text remains available with voices disabled. The reader receives public questions, selected replies, scripted teaching lines and explicitly requested jury prompts. Student names, typed answers, drafts and other players’ chat messages stay out of it. If a simulated follow-up echoes a typed section citation, the voice says “that provision” in its place.
