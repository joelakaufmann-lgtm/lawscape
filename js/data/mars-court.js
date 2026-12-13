// The nine fictional judges of the Judicial Dome. Each has its own floor
// circuit, helmet finish, greeting and topic for recess conversations.
export const MARS_JUSTICES = [
  ['Lyra', '#8bd9d6', [[6,12],[7,13],[8,12],[7,11]],
    'Hello, counsel! Are you here to watch?',
    'Where can I watch?', 'Take a seat behind the brass rail. The center aisle has a good view.'],
  ['Quill', '#d5b5f3', [[8,9],[7,8],[8,7],[8,10]],
    'Welcome! Have you found the library?',
    'Where can I study?', 'Visit the Law Library across the dome. Pick a jurisdiction at the atlas.'],
  ['Vega', '#ff9c7b', [[5,6],[6,7],[6,9],[5,8]],
    'Good to see you. Watch for the press!',
    'Who is reporting?', 'That’s Iris by the press seats. Talk to her about what’s happening on Mars.'],
  ['Atlas', '#87baf3', [[6,3],[6,4],[5,4],[6,5]],
    'Hello, counsel. Looking for the clerk?',
    'Where is the clerk?', 'Face the bench. The clerk’s desk is on your left, near the flag.'],
  ['Nova', '#f6c864', [[11,5],[10,5],[9,4],[11,3]],
    'Welcome to the Supreme Court of Mars.',
    'Why the center chair?', 'I chair the Mars bench. Four colleagues sit on either side of me.'],
  ['Rune', '#92dfa5', [[15,4],[16,3],[14,3],[13,4]],
    'Hello! Want to try the lectern?',
    'What do the lights do?', 'At the lectern, white means five minutes left. Red means time is up.'],
  ['Echo', '#fc9bb2', [[18,6],[19,7],[18,8],[19,5]],
    'Welcome! Have you met our bailiff?',
    'Who calls us back?', 'Derek keeps order. When he calls us back, we head for the two side aisles.'],
  ['Orion', '#8bdfed', [[16,8],[15,7],[16,6],[17,7]],
    'Hello, counsel. Practicing for court?',
    'Where can I practice?', 'Try a deposition in the conference room. You can take or defend testimony.'],
  ['Ceres', '#fcc392', [[17,12],[18,13],[19,12],[17,10]],
    'Welcome, traveler! How was the trip?',
    'What’s in the Great Hall?', 'Look for the busts of former chief justices. Each one has a story.'],
].map(([surname, color, circuit, greeting, question, answer], seat) => {
  const role = seat === 4 ? 'Chief Justice' : 'Associate Justice';
  return {
    seat, id: 'mars_justice_' + seat, surname, role, name: (seat === 4 ? role : 'Justice') + ' ' + surname,
    look: { marsJustice: { color, model: seat } }, circuit, greeting, question, answer,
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
