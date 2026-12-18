# Office A · Hardsell & Firestone

**Invitation.** Design an office where a new associate can ask for a second opinion before taking a difficult call. Choose this location if you want to teach client work through short conversations. [Office B](lq-office.md) is the alternative for teaching research and technology.

## What the player does

Enter the Law Firm lobby, use the side entrance to the Associates’ Floor and select **Mentor’s office**. A lit phone and two visitor chairs lead to a short consultation. The player can leave for their desk at any time.

1. **Read the file.** A client has privately authorized a settlement ceiling. A reporter calls asking what it would take to close the case. The player can inspect the client instruction and the public docket.
2. **Rehearse the call.** Choose “I can confirm the next hearing date,” “We might take less than they think,” or “Let me read you the instruction.” The mentor explains what each line reveals and asks the player to try a safer reply.
3. **Take the call or return to work.** A short debrief separates what the client authorized from what the reporter wants. Offer directions to MBC for the existing Firm interview. No interview starts automatically.

## First pull request

Contribute the door, a fictional mentor and one replayable consultation. Leave Linda’s assignments, existing desks and billable time intact. Visitors from other careers may practice without changing careers. Only the existing press activity can apply its usual penalty.

## Copy into your coding agent

```text
Read CONTRIBUTING.md and docs/contributing/firm-office.md in LawScape.
Implement Office A only. Inspect associates in js/world/zones.js and
the Firm story in js/data/careers.js. Add a reachable mentor office
and return door, map directions in js/data/campus.js and a consultation
action in js/main.js. Put fictional choices and feedback in a small
data module and a keyboard-accessible panel. Keep the exercise private
and ungraded. Preserve desk claims, assignments and press consequences.
Test both travel directions, all replies, retry, an old save and a
non-Firm visitor. Run the contribution checks and return screenshots,
changed files and remaining questions. Do not publish or deploy.
```

[Back to the contribution guide](../../CONTRIBUTING.md)
