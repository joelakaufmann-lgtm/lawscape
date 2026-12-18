# Podcast Studio at MBC

**Invitation.** Shape a three-minute interview as a writer, producer or optional host. A player takes the guest mic and learns how a confident answer can outrun the evidence. The first contribution can be one episode with a producer’s note.

## What the player does

From the Mars Broadcasting Center newsroom, open the **Podcast Studio** door. Two robot microphones face a mixing desk with a waterfront window behind it. A light marks each take. The player can exit to the newsroom at any point.

1. **Choose an episode.** Start with *The last ferry home* (a changed timetable). The other two ideas are *Who wrote the brief?* (an unverified citation) and *A hot mic on Mars* (an unexpected guest).
2. **Make three decisions.** Offer three replies each time. If the player blames an insider, the operator demands evidence. If they stick to the timetable, a rider sends a photo. The next question uses that new information.
3. **Visit the edit desk.** Show how many replies matched the producer’s choices and explain the first missed opportunity. Offer session notes, a one-answer retake, a full replay and a return to episode selection. A retake replaces the discarded branch.

## First pull request

Use the [episode template](episode-template.md). Keep the name generic and label the host as simulated. No audio capture, transmission, saved transcript or Ethics changes. Preserve MBC’s existing **Go on air** interview and news desk. Test all 27 combinations per episode, including a mid-interview exit and a return trip.

## Copy into your coding agent

```text
Read CONTRIBUTING.md and docs/contributing/episode-template.md in LawScape.
Build an offline Podcast Studio from MBC using a fresh zone ID such as
mbc_podcast. Start with the ferry episode. Add entry and return in
js/world/east.js, verify registration in js/world/zones.js and
js/data/campus.js, and wire the mic in js/main.js. Keep episode data
separate from a session-only panel in js/ui/. Preserve the retired
podcast_studio migration in js/state.js. Update the exact newsroom
portal assertion in tests/lobby-gardens.test.mjs to cover the new door
and street exit. Keep old-save and invalid-zone tests. Test retakes,
notes, every choice sequence, mobile layout and multiplayer privacy.
Run the contribution checks. Report the route, screenshots and test
results. Use fictional labels only. Stop before pushing or deploying.
```

[Back to the contribution guide](../../CONTRIBUTING.md)
