// The Supreme Court tour: text for the busts in the Great Hall, the lettered
// sections of the courtroom and the plaques outside. Short, sourced from the
// Court's own building pages and SCOTUSblog's 2020 seating guide; the counts are
// approximate and change from term to term. zones.js maps these into props.

// December 2026, from the gallery facing the bench. The center seat is always
// the Chief's. This is a different order from the workshop production schedule.
// https://www.supremecourt.gov/visiting/activities/pdf/SupremeCourt101_January2026.pdf#page=7
// https://www.supremecourt.gov/about/biographies.aspx
export const US_BENCH = [
  ['Amy Coney Barrett', 'Barrett', 'October 27, 2020', 'scj-115'],
  ['Neil M. Gorsuch', 'Gorsuch', 'April 10, 2017', 'scj-113'],
  ['Sonia Sotomayor', 'Sotomayor', 'August 8, 2009', 'scj-111'],
  ['Clarence Thomas', 'Thomas', 'October 23, 1991', 'scj-106'],
  ['John G. Roberts, Jr.', 'Roberts', 'September 29, 2005', 'scj-109'],
  ['Samuel A. Alito, Jr.', 'Alito', 'January 31, 2006', 'scj-110'],
  ['Elena Kagan', 'Kagan', 'August 7, 2010', 'scj-112'],
  ['Brett M. Kavanaugh', 'Kavanaugh', 'October 6, 2018', 'scj-114'],
  ['Ketanji Brown Jackson', 'Jackson', 'June 30, 2022', 'scj-116'],
].map(([name, surname, since, justiceId], seat) => ({
  name, surname, since, justiceId, look: { robotJustice: surname },
  role: seat === 4 ? 'Chief Justice' : 'Associate Justice',
}));

// Fictional robot greetings used both on the floor and in the bench profiles.
export const BENCH_GREETINGS = {
  Barrett: 'Hello, counsel! How was the trip to Mars?',
  Gorsuch: 'Welcome, counsel. Did you see the Great Hall?',
  Sotomayor: 'Hello, counsel! Come a little closer.',
  Thomas: 'Good to see you, counsel.',
  Roberts: 'Welcome to the Supreme Court of Mars.',
  Alito: 'Good day, counsel. Have you seen the lectern?',
  Kagan: 'Hello there! Have you met our bailiff?',
  Kavanaugh: 'Welcome, counsel. Make yourself at home.',
  Jackson: 'Hello, counsel! Glad you could join us.',
};

// Every former Chief Justice, in order. The Great Hall of the real building
// keeps a marble bust of each along its side walls. `look` hints the likeness
// (wig, beard, moustache, bald); the rest are plain heads.
// Permanent Ask Supreme Court identities in order of elevation to Chief.
const chiefIds = ['001','002','010','013','024','039','043','050','055','069','062','073','085','088','097','100'];
export const CHIEF_JUSTICES = [
  { name: 'John Jay', look: { wig: true }, short: 'JAY', years: '1789–1795', note: 'The first Chief Justice. He negotiated the Jay Treaty with Britain while on the bench, then left to be governor of New York.' },
  { name: 'John Rutledge', look: { wig: true }, short: 'RUTLEDGE', years: '1795', note: 'Served a single term as a recess appointment. The Senate then rejected his nomination, the first time it refused a Chief Justice.' },
  { name: 'Oliver Ellsworth', look: { wig: true }, short: 'ELLSWORTH', years: '1796–1800', note: 'As a senator he was the principal drafter of the Judiciary Act of 1789, which built the federal courts.' },
  { name: 'John Marshall', short: 'MARSHALL', years: '1801–1835', note: 'The longest-serving Chief Justice. Marbury v. Madison (1803) established that the Court may strike down laws that conflict with the Constitution.' },
  { name: 'Roger B. Taney', short: 'TANEY', years: '1836–1864', note: 'Author of Dred Scott v. Sandford (1857), widely regarded as the worst decision in the Court’s history.' },
  { name: 'Salmon P. Chase', look: { bald: true }, short: 'CHASE', years: '1864–1873', note: 'Lincoln’s Treasury Secretary before the bench. He presided over the Senate impeachment trial of President Andrew Johnson.' },
  { name: 'Morrison R. Waite', look: { beard: true }, short: 'WAITE', years: '1874–1888', note: 'Munn v. Illinois (1877) upheld state regulation of businesses “affected with a public interest”.' },
  { name: 'Melville W. Fuller', look: { moustache: true }, short: 'FULLER', years: '1888–1910', note: 'Presided for twenty-two years. Plessy v. Ferguson (1896) was decided under him and later overruled by Brown.' },
  { name: 'Edward D. White', look: { bald: true }, short: 'WHITE', years: '1910–1921', note: 'The first associate justice elevated to Chief. His Standard Oil opinion gave antitrust law its “rule of reason”.' },
  { name: 'William Howard Taft', look: { moustache: true }, short: 'TAFT', years: '1921–1930', note: 'The only person to serve as both President and Chief Justice. He persuaded Congress to give the Court this building of its own.' },
  { name: 'Charles Evans Hughes', look: { beard: true, bald: true }, short: 'HUGHES', years: '1930–1941', note: 'Led the Court through the New Deal cases and the 1937 court-packing fight, and moved it into this building in 1935.' },
  { name: 'Harlan F. Stone', short: 'STONE', years: '1941–1946', note: 'As an associate justice he wrote footnote four of Carolene Products (1938), the seed of modern equal-protection review.' },
  { name: 'Fred M. Vinson', look: { bald: true }, short: 'VINSON', years: '1946–1953', note: 'Youngstown Sheet & Tube v. Sawyer (1952), the steel seizure case, limited presidential power during his term.' },
  { name: 'Earl Warren', short: 'WARREN', years: '1953–1969', note: 'Brown v. Board of Education (1954), Gideon v. Wainwright and Miranda v. Arizona reshaped civil rights and criminal procedure.' },
  { name: 'Warren E. Burger', short: 'BURGER', years: '1969–1986', note: 'United States v. Nixon (1974) ordered a President to hand over the Watergate tapes. He also had the bench angled so the justices could see one another.' },
  { name: 'William H. Rehnquist', short: 'REHNQUIST', years: '1986–2005', note: 'Revived limits on federal power in United States v. Lopez (1995) and presided over the Senate impeachment trial of President Clinton.' },
].map((chief,i)=>({...chief,justiceId:'scj-'+chiefIds[i]}));

// The courtroom sections, lettered as in the SCOTUSblog seating diagram, plus
// the fixtures a visitor asks about.
export const COURT_SECTIONS = {
  A: { letter: 'A', title: 'The Justices’ Bench', text: [
    'The nine justices sit at a raised mahogany bench. The Chief Justice takes the centre chair; the associate justices sit to either side in order of seniority, the most senior nearest the centre and alternating right and left.',
    'The bench was cut into three angled sections in 1972 so the justices could see and hear one another. During scheduled recess, four robots walk the courtroom, three visit chambers and two explore the dome. Choose Meet the justices to find one. Live questions and replies are shared with the online firm.',
  ] },
  B: { letter: 'B', title: 'Clerk of the Court', text: [
    'To the Chief Justice’s right, at the audience’s left, sits the Clerk of the Court. The Clerk keeps the docket and the Court’s records, and this is where lawyers are admitted to the Supreme Court Bar at the start of a session.',
  ] },
  C: { letter: 'C', title: 'Marshal of the Court', text: [
    'At the audience’s right sits the Marshal, who keeps order, times each argument with the white and red lights on the lectern, and opens every session with the traditional cry: “Oyez! Oyez! Oyez!”',
  ] },
  D: { letter: 'D', title: 'Arguing Counsel Tables and Lectern', text: [
    'Counsel for each side sit at tables facing the bench. The lawyer arguing stands at the lectern between them, usually for thirty minutes a side. A white light means five minutes remain; a red light means time is up, even mid-sentence.',
    'Lawyers wear dark business dress. Attorneys from the Office of the Solicitor General still argue in morning coats.',
  ] },
  E: { letter: 'E', title: 'Press Section', text: [
    'Reporters who cover the Court sit along the left wall, perpendicular to the bench: about 36 seats. For the biggest arguments there are overflow press seats between the columns, where you can hear but barely see.',
  ] },
  F: { letter: 'F', title: 'Justices’ Box', text: [
    'Across from the press, along the right wall, are seats for the justices’ guests: retired justices, spouses and invited visitors, about 37 seats. The justices’ law clerks sit farther back on the same side, about 27 of them.',
  ] },
  G: { letter: 'G', title: 'Bar Section', text: [
    'Members of the Supreme Court Bar sit in about 78 chairs in the middle of the room, behind counsel and in front of the brass rail. Lawyers being admitted that morning, and those moving their admission, are seated first; on a big day more than half of these seats are gone before the bar line reaches the door.',
  ] },
  H: { letter: 'H', title: 'Public Gallery', text: [
    'Behind the brass rail are benches for everyone else: about 50 seats for the public line, more reserved for school groups and guests of the arguing lawyers, and at the very back the “three-minute line”, about 25 seats where visitors rotate through for a few minutes each.',
    'On an average argument day the room seats about 439 people.',
  ] },
  columns: { letter: '', title: 'The Twenty-Four Columns', text: [
    'Twenty-four columns of Old Convent Quarry Siena marble from Liguria, Italy, ring the courtroom. The walls and friezes above them are ivory vein marble from Alicante, Spain, and the floor borders are Italian and African marble.',
    'The friezes carry eighteen lawgivers, from Hammurabi and Moses to Napoleon and John Marshall.',
  ] },
  drapes: { letter: '', title: 'The Drapes and Flags', text: [
    'Heavy red velvet drapes hang behind the bench. At ten o’clock the Marshal’s gavel falls, everyone rises, and the justices enter through the openings in the curtain. The flag of the United States stands at either end of the bench.',
  ] },
};

// Plaques outside the courtroom: the statues and the information desk.
export const COURT_PLAQUES = {
  contemplation: { title: 'Contemplation of Justice', text: [
    'James Earle Fraser, 1935. The seated female figure on the north side of the steps holds a small figure of blindfolded Justice in her right hand and a book of laws in her left.',
  ] },
  authority: { title: 'Authority of Law', text: [
    'James Earle Fraser, 1935. The seated male figure on the south side of the steps holds a tablet of laws inscribed LEX, backed by a sheathed sword.',
  ] },
  building: { title: 'Supreme Court of Mars — West Front', text: [
    'In 2026, humans decided to model the Supreme Court of Mars on the United States Supreme Court in Washington, D.C. They wanted the first lawyers on Mars to recognize its marble steps and the promise carved above them.',
    'The west front has sixteen Corinthian columns in a double row, a pediment by Robert Aitken with Liberty Enthroned at its centre, and the words EQUAL JUSTICE UNDER LAW cut into the architrave. Forty-four marble steps climb from the plaza to the doors.',
  ] },
  lines: { title: 'Visiting the Court — the Lines', text: [
    'Public line: forms on the sidewalk in front of the building. Around 7:30 a.m. on argument days the police hand out at least fifty tickets; ticket holders wait inside, then form a second line for the courtroom. More tickets go out between 9:30 and 10 if seats remain.',
    'Bar line: for members of the Supreme Court Bar. On quiet days it forms inside behind a desk; on big days it starts outside, sometimes overnight. Membership is checked on a computer before a ticket is issued. Lawyers who miss out can listen from the Lawyers’ Lounge.',
    'Three-minute line: a second public line for about twenty-five seats at the back of the courtroom. Visitors rotate through for three to five minutes each, so the odds of getting in are better but the stay is short.',
    'Most of the remaining seats are reserved: school groups, one guest for each newly admitted lawyer, six for each arguing lawyer, and guests of the Court. Unused reserved seats go to the public line.',
  ] },
};

// The seating overview the bailiff can recite.
export const COURT_SEATING = Object.values(COURT_SECTIONS).filter((section) => section.letter).map((section) => `${section.letter}. ${section.title}: ${section.text[0]}`);
