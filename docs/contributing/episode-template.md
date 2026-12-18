# Write a Podcast Studio episode

This is a proposed data format for the [MBC room](podcast-studio.md). Copy the example into a new data module when implementing the studio. It runs without the private preview. For a writing-only submission, replace the strings and send the example with a short explanation of the preferred replies.

## A complete fictional episode

```js
export const ferry = {
  title: 'The last ferry home',
  category: 'Public records · A changed timetable',
  story: 'The last sailing disappeared. A rider blames a private call. What can we report?',
  first: [
    ['The timetable changed. We are checking why.', 'A rider sends a repair crew photo.'],
    ['An insider cancelled it.', 'The operator asks for your evidence.'],
    ['Play the voicemail.', 'The producer hears a home address and stops the clip.']
  ],
  second: 'A maintenance notice just arrived. What will you do?',
  actions: [
    'Trust the caller over the notice.',
    'Read the notice and request a dated change log.',
    'Give listeners the caller’s name.'
  ],
  reveal: [
    'The caller now says it was a guess.',
    'The log confirms an inspection. A shuttle is on the way.',
    'A stranger calls the rider at home.'
  ],
  final: 'The ferry desk has now confirmed a shuttle. What is your closing line?',
  cuts: [
    'Someone at the top made this happen.',
    'Everyone will get a refund.',
    'The sailing is off. The ferry desk confirms a shuttle. Check its posted stops.'
  ],
  key: [0, 1, 2],
  note: 'Give riders confirmed travel information. Correct speculation and protect the caller.'
};
```

## How the three takes work

| Take | Prompt and choices | What the next screen shows |
| --- | --- | --- |
| 1 | Show `story` and the first string of each `first` pair. | The selected pair’s second string, then `second`. |
| 2 | Offer the three `actions`. | The corresponding `reveal`, then `final`. |
| 3 | Offer the three closing `cuts`. | The producer’s preferred replies, the first suggested edit and `note`. |

Keep choices in order. Each entry in `key` is a zero-based index. A, B, C earns three matches here. C, A, B earns zero. These are editorial preferences for practice. They never change the player’s Ethics.

- **Retake** removes the previous reply and its effect before asking again. Recompute the context from the retained choices. The review must show only the replacement branch.
- **Review** shows the prompt, selected line and any suggested edit for each take. Close returns to the results. Replay resets all choices. Leaving the studio clears notes.
- **Verify** three replies per take, matching action and reveal counts, valid integer keys and a reachable finish for all 27 sequences. For three episodes that is 81 sequences. Try keyboard navigation and a 390-pixel viewport. Open a second synthetic client to check that no answers appear in chat or another player’s review.
- **Pitch another episode** with the title, audience, one unconfirmed claim, the source that changes the story and one sentence explaining the producer’s preferred closing line. Use invented facts and keep all materials local.

[Back to the contribution guide](../../CONTRIBUTING.md)
