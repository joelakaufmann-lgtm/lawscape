# Office B · LQ HQ

**Invitation.** Host office hours for players who want to see how a lawyer checks a tool’s work. Choose this setting for an independent workshop open to every career. [Office A](firm-office.md) offers the client-work version of the same mentor role.

## What the player does

Enter LQ HQ, ride the elevator to the Conference Room and open **Office hours** beside the meeting area. A monitor shows a proposed slide beside its source. A visitor chair opens a two-minute exercise.

1. **Inspect the claim.** A slide says a fictional court approved every shipment. The supplied excerpt says the court postponed a hearing. The presenter has sixty seconds before the demo. The player can inspect the excerpt without a timer.
2. **Choose the next step.** Present the claim, soften it to “probably approved,” or remove it and flag the missing support. Each branch previews the audience’s follow-up question.
3. **Repair the slide.** Select a replacement line supported by the excerpt and compare the before-and-after wording. The mentor asks which source would be needed to go further. Replay or return to the committee table.

## First pull request

Add one office entrance and one fictional source pair. Preserve the archive, committee replay, existing elevator stops and HQ access rules. No external research service or model key is needed. The visitor leaves with a practical habit of checking the exact words that support a claim.

## Copy into your coding agent

```text
Read CONTRIBUTING.md and docs/contributing/lq-office.md in LawScape.
Implement Office B only. Inspect LQ_CONFERENCE in js/world/lq-lobby.js.
Add a reachable office and return route without blocking meeting_wall,
chairs or elevator travel. Register the room in js/world/zones.js and
js/data/campus.js. Wire Office hours in js/main.js. Use a clearly
fictional excerpt, three responses and an edited slide in a local
panel. No external calls, career gate, scoring or stored answers.
Preserve HQ admission behavior. Test the archive and elevator, all
three responses, replay, exit, keyboard and phone layouts. Run the
contribution checks. Return screenshots and test results. Do not add
a second office, publish a real identity, push or deploy.
```

[Back to the contribution guide](../../CONTRIBUTING.md)
