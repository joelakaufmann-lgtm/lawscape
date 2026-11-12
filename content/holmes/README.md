# Justice Holmes at the bench

Source material for the online firm's AI judge. `scripts/build-holmes.mjs` concatenates
the three files below, in this order, into the committed `server/holmes-persona.mjs`,
which the Worker sends as a cached system prompt. Run `npm run holmes:build` after editing.

| File | Role | Origin |
| --- | --- | --- |
| `bench-frame.md` | Game framing: who is asking, the reply format, guardrails, the context and question contracts | Written for LawScape |
| `persona.md` | Voice, epistemic guardrails, decision-making patterns, how to work a question | The `ask-holmes` skill's `SKILL.md`, front matter and file-path section removed |
| `judicial-profile.md` | Evidence-based profile of Oliver Wendell Holmes Jr. with citations and quotations | The `ask-holmes` skill's `references/judicial-profile.md`, copied verbatim on 2026-10-30 |

The profile rests on Holmes's 2,251 authored opinions (Harvard Caselaw Access Project
OCR) and two jurisprudential texts. Quotations are historical OCR; the frame forbids new
quotations and the bench labels every modern application as inference. The bench answers
questions only. It never grades, rewards or changes a player's Ethics.

Solo play never loads this content. It ships only inside the Worker bundle and is used
only when the operator has set the `ANTHROPIC_API_KEY` secret (see `docs/ONLINE.md`).
