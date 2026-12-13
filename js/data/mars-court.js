import { US_BENCH, BENCH_GREETINGS } from './court.js';

// The route belongs to the seat, the artwork and greeting to the justice.
// These are fictional lines for the robots in the Judicial Dome.
const recess = [
  [[[6,12],[7,13],[8,12],[7,11]],
    'Where can I watch?', 'Take a seat behind the brass rail. The center aisle has a good view.'],
  [[[8,9],[7,8],[8,7],[8,10]],
    'Where can I study?', 'Visit the Law Library across the dome. Pick a jurisdiction at the atlas.'],
  [[[5,6],[6,7],[6,9],[5,8]],
    'Who is reporting?', 'That’s Iris by the press seats. Ask her what’s happening on Mars.'],
  [[[6,3],[6,4],[5,4],[6,5]],
    'Where is the clerk?', 'Face the bench. The clerk’s desk is on your left, near the flag.'],
  [[[11,5],[10,5],[9,4],[11,3]],
    'Why the center chair?', 'I chair the Mars bench. Four colleagues sit on either side of me.'],
  [[[15,4],[16,3],[14,3],[13,4]],
    'What do the lights do?', 'At the lectern, white means five minutes left. Red means time is up.'],
  [[[18,6],[19,7],[18,8],[19,5]],
    'Who calls us back?', 'Derek keeps order. When he calls us back, we take the two side aisles.'],
  [[[16,8],[15,7],[16,6],[17,7]],
    'Where can I practice?', 'Try a deposition in the conference room. You can take or defend testimony.'],
  [[[17,12],[18,13],[19,12],[17,10]],
    'What’s in the Great Hall?', 'Look for the busts of former chief justices. Each one has a story.'],
];

export const MARS_JUSTICES = US_BENCH.map((justice, seat) => {
  const [circuit, question, answer] = recess[seat];
  const { surname, role } = justice;
  return {
    ...justice, seat, id: 'mars_justice_' + seat, fullName: justice.name,
    name: (role === 'Chief Justice' ? role : 'Justice') + ' ' + surname,
    circuit, greeting: BENCH_GREETINGS[surname], question, answer,
    talk: 'mars_justice', icon: 'dot',
  };
});

export const COURT_LABELS = { recess: 'Recess', returning: 'All rise', session: 'In session' };
export const COURT_HOURS = 'The Mars court sits from 9 to 10 AM, 11 AM to noon, 1 to 2 PM and 3 to 4 PM.';

// Use the same local sol as the HUD. A ten-minute call gives the judges
// about eight real seconds to walk back, including the last lap of the aisle.
export function courtPeriod(minute) {
  for (const start of [540, 660, 780, 900]) {
    if (minute >= start && minute < start + 60) return 'session';
    if (minute >= start - 10 && minute < start) return 'returning';
  }
  return 'recess';
}

// Tile row behind the three sloping faces, relative to the bench origin.
export function chairRow(seat) {
  return -.30 + Math.max(0, Math.abs(seat - 4) - 1.5) * .11;
}
