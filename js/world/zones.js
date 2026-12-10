// Zone definitions: floor tiles, props, portals, NPCs, and interaction nodes.
// The world is an office suite, apartment, the Supreme Court, Shannon’s lounge and
// the street that joins the buildings. Office portals lead to the partners'
// offices and conference room; every building door opens onto the street.
//
// Tile chars: 'w' wood  'r' rug  'm'/'M' marble  'p' pavement  'a' asphalt
//             'c' crosswalk  '.'/',' grass  'd' gravel path  'o' pond
//             'x' void (never walkable; so are 'a' and 'o', see tileBlocked)
// Prop extras: `facing:'n'` (chairs/benches open toward the back wall),
// `screen:'n'` (desk monitors face the person seated north of the desk),
// `broken:()=>bool` (Liz's chair), `label` (bookshelf plaque).
// NPC extras: `seated:true`, `wander:true`, `look` may be a function.

import { hasUpgrade, state, persistenceMode, homeHas, homePet } from '../state.js';
import { CHIEF_JUSTICES, COURT_SECTIONS, COURT_PLAQUES } from '../data/court.js';

// The online firm has no computer in the main office: attorneys work from
// the Associates' Floor.
const onlineFirm = () => persistenceMode() === 'server';

const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Tiles nobody can stand on: void, the road (cars only) and open water.
export function tileBlocked(ch) { return ch === 'x' || ch === 'a' || ch === 'o'; }

// Courtroom plaques: a museum plaque (or a column or rail that carries one)
// explaining a lettered section of the Supreme Court's seating chart.
const courtPlaque = (x, y, key, type = 'plaque') => {
  const s = COURT_SECTIONS[key];
  return { type, x, y, section: s.letter, short: s.title, title: `${s.letter ? `${s.letter}. ` : ''}${s.title}`, text: s.text,
    interact: { label: `${s.title}${s.letter ? ` — ${s.letter}` : ''}`, action: 'court_plaque' } };
};
// The Clerk's and the Marshal's desks at either end of the bench.
const courtDesk = (x, y, key) => ({ ...courtPlaque(x, y, key, 'clerkcounter'), screen: 'n' });

export const ZONES = {
  // ------------------------------------------------------------------ OFFICE
  office: {
    id: 'office',
    name: 'Hardsell & Firestone — Main Office',
    w: 14, h: 12,
    walls: 'wood',
    spawn: { x: 6, y: 10 },
    tile(x, y) {
      if (inRect(x, y, 4, 3, 8, 6)) return 'r';
      return 'w';
    },
    props: [
      { type: 'desk', x: 6, y: 1, visible: () => !onlineFirm(),
        tier: () => (hasUpgrade('subscription') ? 1 : 0),
        monitors: () => (hasUpgrade('monitor') ? 2 : 1),
        phone: () => hasUpgrade('work_phone'),
        interact: { label: 'Your Computer — BarMail', action: 'email' } },
      { type: 'floorsign', x: 6, y: 1, text: 'WORKSTATIONS', visible: onlineFirm,
        interact: { label: 'Workstations are on the Associates’ Floor', action: 'go_associates' } },
      { type: 'caseboard', x: 2, y: 1,
        interact: { label: 'Case Board — Your Record', action: 'record' } },
      { type: 'bookshelf', x: 10, y: 1, full: () => hasUpgrade('subscription'),
        interact: { label: 'Ethics Treatises — Rule Library', action: 'rules' } },
      { type: 'cabinet', x: 3, y: 3,
        interact: { label: 'Office Upgrades Catalog', action: 'shop_office' } },
      { type: 'filingstation', x: 1, y: 3,
        interact: { label: 'Filing Cabinet — Review Documents', action: 'doc_review' } },
      { type: 'paralegaldesk', x: 1, y: 8 },
      { type: 'paralegaldesk', x: 9, y: 8, visible: () => hasUpgrade('paralegal') },
      { type: 'officechair', x: 9, y: 9, visible: () => hasUpgrade('paralegal') },
      // Liz sits at the screen side of her desk. The chair is broken until the
      // "Chair for Liz Loza" upgrade replaces it.
      { type: 'officechair', x: 1, y: 9, broken: () => !hasUpgrade('liz_chair') },
      { type: 'coffeemachine', x: 12, y: 1, owned: () => true, visible: () => hasUpgrade('espresso'),
        interact: { label: 'Espresso Machine — +5 Ethics, sobers you up', action: 'espresso' } },
      { type: 'plant', x: 1, y: 6, visible: () => hasUpgrade('houseplants') },
      { type: 'plant', x: 4, y: 1, visible: () => hasUpgrade('houseplants') },
      { type: 'fridge', x: 1, y: 1, stocked: () => true, visible: () => hasUpgrade('snack_fridge'),
        interact: { label: 'Snack Fridge — grab a snack (+8 Ethics)', action: 'snack' } },
    ],
    portals: [
      { x: 13, y: 2, label: 'Jim Hardsell’s Corner Office', to: 'corner_office' },
      { x: 13, y: 5, label: 'Linda Firestone’s Office', to: 'linda_office' },
      { x: 13, y: 7, label: 'Associates’ Floor', to: 'associates', dest: { x: 16, y: 6 } },
      { x: 13, y: 9, label: 'Conference Room', to: 'conference_room' },
      { x: 6, y: 11, label: 'Leave the Office — to the street', to: 'street', dest: { x: 4, y: 2 } },
    ],
    npcs: [
      { id: 'secretary', name: 'Liz Loza, Secretary', x: 1, y: 9, seated: true,
        look: { suit: '#6e2436', gender: 'female', skin: 2, hair: 1, hairStyle: 3, eye: 2 },
        icon: 'dot', talk: 'secretary' },
      { id: 'paralegal', name: 'Riley Readsalot, Paralegal', x: 9, y: 9, seated: true,
        look: { suit: '#3f5d4b', gender: 'nonbinary', skin: 2, hair: 4, hairStyle: 2, eye: 2 },
        icon: 'dot', talk: 'paralegal',
        visible: () => hasUpgrade('paralegal') },
    ],
  },

  // ---------------------------------------------------------- CORNER OFFICE
  corner_office: {
    id: 'corner_office',
    name: 'Jim Hardsell’s Corner Office',
    w: 10, h: 8,
    walls: 'navy',
    spawn: { x: 5, y: 6 },
    tile(x, y) {
      if (inRect(x, y, 3, 3, 6, 5)) return 'r';
      return 'w';
    },
    props: [
      { type: 'wallwindow', x: 1, y: 0 },
      { type: 'wallwindow', x: 3, y: 0 },
      { type: 'wallwindow', x: 5, y: 0 },
      { type: 'wallwindow', x: 7, y: 0 },
      { type: 'executivedesk', x: 3, y: 3, nameplate: true, screen: 'n' },
      { type: 'officechair', x: 4, y: 2 },
      { type: 'clientchair', x: 3, y: 5, facing: 'n' },
      { type: 'clientchair', x: 6, y: 5, facing: 'n' },
      { type: 'safe', x: 1, y: 5, empty: () => state.moneybagsStolen,
        interact: { label: 'Mr. Hardsell’s Safe — Client Gold', action: 'moneybags_safe' } },
      { type: 'barcart', x: 8, y: 1,
        interact: { label: 'Bar Cart — Decanter and Glass', action: 'whiskey' } },
      { type: 'filecabinet', x: 1, y: 3,
        interact: { label: 'File Cabinet — Restricted Matter', action: 'conflict_files' } },
    ],
    portals: [
      { x: 5, y: 7, label: 'Return to the Main Office', to: 'office', dest: { x: 12, y: 2 } },
    ],
    npcs: [
      { id: 'jim', name: 'Jim Hardsell, Managing Partner', x: 4, y: 2, seated: true,
        look: { suit: '#2b2b33', gender: 'male', skin: 4, hair: 3, hairStyle: 0, eye: 0 },
        icon: 'dot', talk: 'jim' },
    ],
  },

  // ----------------------------------------------------------- LINDA OFFICE
  linda_office: {
    id: 'linda_office',
    name: 'Linda Firestone’s Office',
    w: 9, h: 8,
    walls: 'burgundy',
    spawn: { x: 4, y: 6 },
    tile(x, y) {
      if (inRect(x, y, 2, 3, 6, 5)) return 'r';
      return 'w';
    },
    props: [
      { type: 'wallwindow', x: 1, y: 0 },
      { type: 'wallwindow', x: 3, y: 0 },
      { type: 'wallwindow', x: 5, y: 0 },
      { type: 'executivedesk', x: 3, y: 3, nameplate: true, screen: 'n' },
      { type: 'officechair', x: 4, y: 2 },
      { type: 'bookshelf', x: 7, y: 1, full: true, label: 'CASE REPORTS' },
      { type: 'plant', x: 1, y: 5 },
      { type: 'zengarden', x: 1, y: 3,
        interact: { label: 'Zen Garden — Rake the Sand', action: 'zen_garden' } },
      { type: 'treadmill', x: 7, y: 4,
        interact: { label: 'Walking Treadmill — Linda’s', action: 'treadmill' } },
    ],
    portals: [
      { x: 4, y: 7, label: 'Return to the Main Office', to: 'office', dest: { x: 12, y: 5 } },
    ],
    npcs: [
      { id: 'linda', name: 'Linda Firestone, Partner', x: 4, y: 2, seated: true,
        look: { suit: '#6e2436', gender: 'female', skin: 1, hair: 2, hairStyle: 1, eye: 1 },
        icon: 'dot', talk: 'linda',
        // Every so often Linda leaves her chair for a spell on the walking treadmill.
        routine: { firstAfterMs: 25000, everyMs: 95000, forMs: 32000, via: { x: 6, y: 5 }, spot: { x: 7, y: 5 }, back: { x: 5, y: 2 }, activity: 'treadmill' } },
    ],
  },

  // --------------------------------------------------------- CONFERENCE ROOM
  conference_room: {
    id: 'conference_room',
    name: 'Conference Room',
    w: 11, h: 9,
    walls: 'green',
    spawn: { x: 5, y: 7 },
    tile(x, y) {
      if (inRect(x, y, 3, 3, 7, 6)) return 'r';
      return 'w';
    },
    props: [
      { type: 'tv', x: 4, y: 1 },
      { type: 'conftable', x: 4, y: 4,
        interact: { label: 'Conference Table — Deposition Practice (preview)', action: 'deposition' } },
      { type: 'clientchair', x: 3, y: 4 },
      { type: 'clientchair', x: 7, y: 4 },
      { type: 'clientchair', x: 4, y: 6, facing: 'n' },
      { type: 'clientchair', x: 6, y: 6, facing: 'n' },
      { type: 'plant', x: 1, y: 2 },
      { type: 'plant', x: 1, y: 7 },
      { type: 'plant', x: 10, y: 2 },
      { type: 'plant', x: 10, y: 7 },
    ],
    portals: [
      { x: 5, y: 8, label: 'Return to the Main Office', to: 'office', dest: { x: 12, y: 9 } },
    ],
    npcs: [],
  },

  // --------------------------------------------------------------- COURTROOM
  // -------------------------------------------------------------- GREAT HALL
  // The Supreme Court's entrance hall: a double row of marble columns, busts
  // of the former Chief Justices along the walls, and the bronze doors into
  // the courtroom. Every bust and plaque reads aloud.
  great_hall: {
    id: 'great_hall',
    name: 'Supreme Court — Great Hall',
    w: 9, h: 19,
    walls: 'marble',
    spawn: { x: 4, y: 17 },
    tile(x) { return x >= 3 && x <= 5 ? 'm' : 'M'; },
    props: [
      { type: 'bronzedoors', x: 3, y: 0, title: COURT_PLAQUES.doors.title, text: COURT_PLAQUES.doors.text, panel: true,
        interact: { label: COURT_PLAQUES.doors.title, action: 'court_plaque' } },
      { type: 'sconce', x: 1, y: 0 },
      { type: 'sconce', x: 7, y: 0 },
      ...CHIEF_JUSTICES.map((chief, i) => ({
        type: 'bust', x: i % 2 ? 8 : 1, y: 2 + Math.floor(i / 2) * 2, short: chief.short,
        title: `${chief.name}, Chief Justice ${chief.years}`, text: [chief.note],
        interact: { label: `Bust — ${chief.name} (${chief.years})`, action: 'court_plaque' },
      })),
      ...[3, 6, 9, 12, 15].flatMap((y) => [{ type: 'marblecolumn', x: 2, y }, { type: 'marblecolumn', x: 6, y }]),
      { type: 'plaque', x: 2, y: 17, short: 'THE BUILDING', title: COURT_PLAQUES.building.title, text: COURT_PLAQUES.building.text, panel: true,
        interact: { label: COURT_PLAQUES.building.title, action: 'court_plaque' } },
      { type: 'clerkcounter', x: 6, y: 17, title: COURT_PLAQUES.lines.title, text: COURT_PLAQUES.lines.text, panel: true,
        interact: { label: 'Information Desk — Visiting the Court', action: 'court_plaque' } },
    ],
    portals: [
      { x: 4, y: 1, label: 'The Bronze Doors — into the Courtroom', to: 'courtroom', dest: { x: 12, y: 19 } },
      { x: 4, y: 18, label: 'Leave the Court — to Juris Avenue', to: 'street', dest: { x: 21, y: 2 } },
    ],
    npcs: [],
  },

  // --------------------------------------------------------------- COURTROOM
  // Laid out like the Supreme Court's courtroom (SCOTUSblog's seating chart,
  // sections A–H): the nine-seat bench under red drapes, the Clerk and the
  // Marshal at either end, counsel tables and the lectern, press to the left,
  // the justices' guests to the right, the bar section, then the brass rail
  // and the public gallery. The witness stand is a simulation addition.
  courtroom: {
    id: 'courtroom',
    name: 'Supreme Court — Courtroom',
    w: 24, h: 21,
    walls: 'marble',
    spawn: { x: 12, y: 19 },
    tile(x, y) {
      if (y <= 14 || (x >= 11 && x <= 13)) return 'm';
      return 'M';
    },
    props: [
      ...[6, 8, 10, 12, 14, 16].map((x) => ({ type: 'drape', x, y: 0 })),
      { type: 'scotusbench', x: 8, y: 1, interact: { label: (prop) => prop.awake ? 'Approach the bench — Justice Holmes' : 'The Justices’ Bench — Court Not in Session', action: 'judge' } },
      { type: 'flag', x: 7, y: 1 },
      { type: 'flag', x: 17, y: 1 },
      courtDesk(4, 2, 'B'),
      courtDesk(18, 2, 'C'),
      ...[3, 8, 13, 18].flatMap((y) => (y === 13 ? [] : [{ type: 'marblecolumn', x: 1, y }]).concat({ type: 'marblecolumn', x: 23, y })),
      { type: 'witnessstand', x: 6, y: 4, title: COURT_SECTIONS.witness.title, text: COURT_SECTIONS.witness.text,
        interact: { label: 'Witness Stand (simulation only)', action: 'court_plaque' } },
      { type: 'lectern', x: 12, y: 5, section: 'D', title: COURT_SECTIONS.D.title, text: COURT_SECTIONS.D.text,
        interact: { label: 'The Lectern — D', action: 'court_plaque' } },
      { type: 'counseltable', x: 9, y: 6 },
      { type: 'counseltable', x: 13, y: 6 },
      ...[9, 10, 13, 14].map((x) => ({ type: 'clientchair', x, y: 7, facing: 'n' })),
      ...[5, 7, 9].flatMap((y) => [
        { type: 'pressbench', x: 2, y, facing: 'e' }, { type: 'pressbench', x: 4, y, facing: 'e' },
        { type: 'pressbench', x: 20, y, facing: 'w' }, { type: 'pressbench', x: 22, y, facing: 'w' },
      ]),
      ...[9, 11, 13].flatMap((y) => [{ type: 'chairrow', x: 9, y, facing: 'n' }, { type: 'chairrow', x: 13, y, facing: 'n' }]),
      courtPlaque(16, 9, 'G'),
      courtPlaque(3, 11, 'E'),
      courtPlaque(21, 11, 'F'),
      courtPlaque(1, 13, 'columns', 'marblecolumn'),
      ...[...Array(11)].map((_, i) => ({ type: 'brassrail', x: 1 + i, y: 15 })),
      ...[...Array(10)].map((_, i) => ({ type: 'brassrail', x: 14 + i, y: 15 })),
      courtPlaque(13, 15, 'H', 'brassrail'),
      ...[17, 19].flatMap((y) => [3, 5, 7, 9, 14, 16, 18, 20].map((x) => ({ type: 'bench', x, y, facing: 'n' }))),
    ],
    portals: [
      { x: 12, y: 20, label: 'Leave the Courtroom — to the Great Hall', to: 'great_hall', dest: { x: 4, y: 2 } },
    ],
    npcs: [
      { id: 'derek_balam', name: 'Derek Balam, Bailiff', x: 18, y: 4,
        look: { suit: '#1f3a5f', shirt: '#c8d8e6', tie: '#34363c', skin: 3, hair: 6, hairStyle: 6, eye: 0, facialHair: 2, faceShape: 1, silhouette: 'relaxed', outfit: 'trousers', badge: true },
        icon: 'dot', talk: 'bailiff' },
    ],
  },

  // --------------------------------------------------------------- THE SIDEBAR
  sidebar: {
    id: 'sidebar', name: 'Shannon’s — Local Lounge',
    w: 14, h: 12, walls: 'green', spawn: { x: 7, y: 10 },
    tile(x, y) {
      if (inRect(x, y, 8, 4, 12, 10) || inRect(x, y, 1, 7, 5, 10)) return 'r';
      return 'w';
    },
    props: [
      { type: 'sidebarback', x: 2, y: 1 },
      { type: 'sidebarcounter', x: 2, y: 3,
        interact: { label: 'B.A.R.T. — Order a Drink', action: 'bartender' } },
      { type: 'barstool', x: 2, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 4, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 6, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'topictable', x: 9, y: 4, label: 'EVIDENCE', topic: 'evidence',
        interact: { label: 'Evidence Table', action: 'sidebar_chat' } },
      { type: 'clientchair', x: 12, y: 4 },
      { type: 'topictable', x: 9, y: 8, label: 'AI & AGENTS', topic: 'agents',
        interact: { label: 'AI & Agents Table', action: 'sidebar_chat' } },
      { type: 'clientchair', x: 12, y: 8 },
      { type: 'topictable', x: 2, y: 8, label: 'WRITING', topic: 'writing',
        interact: { label: 'Writing Table', action: 'sidebar_chat' } },
      { type: 'clientchair', x: 5, y: 8 },
      { type: 'scoreboard', x: 10, y: 1,
        interact: { label: 'Billable Hours — High Score Board', action: 'high_scores' } },
      { type: 'plant', x: 1, y: 6 },
      { type: 'plant', x: 12, y: 2 },
      { type: 'floorlamp', x: 1, y: 10 },
      { type: 'arcade', x: 8, y: 1,
        interact: { label: 'Briefcase Dash — Arcade Cabinet', action: 'arcade' } },
    ],
    portals: [{ x: 7, y: 11, label: 'Leave Shannon’s — to the street', to: 'street', dest: { x: 29, y: 2 } }],
    npcs: [
      { id: 'sidebar_host', name: 'B.A.R.T., Robotic Butler & Bartender', x: 5, y: 2,
        look: { robotButler: true },
        icon: 'dot', talk: 'sidebar_host' },
    ],
  },

  // ------------------------------------------------------- ASSOCIATES' FLOOR
  // Open-plan associate area shared by every attorney at the firm. Desks are
  // claimed one at a time; the occupant's name appears on the brass plate.
  associates: {
    id: 'associates', name: 'Hardsell & Firestone — Associates’ Floor',
    w: 18, h: 13, walls: 'wood', spawn: { x: 9, y: 11 },
    tile(x, y) {
      if (inRect(x, y, 2, 5, 15, 6)) return 'r';
      return 'w';
    },
    props: [
      ...[['A1', 2, 3], ['A2', 6, 3], ['A3', 10, 3], ['A4', 14, 3], ['B1', 2, 8], ['B2', 6, 8], ['B3', 10, 8], ['B4', 14, 8]]
        .map(([deskId, x, y]) => ({
          type: 'opendesk', x, y, deskId, seat: { x, y: y - 1 }, screen: 'n', occupant: null, deskLabel: '', monitors: () => 1,
          interact: { label: (prop) => prop.occupant ? `${prop.deskLabel || `Open desk ${deskId}`} — ${prop.occupant}` : `Open desk ${deskId} — Sit down`, action: 'desk_sit' },
        })),
      // One chair per desk, on the seat tile behind it.
      ...[[2, 2], [6, 2], [10, 2], [14, 2], [2, 7], [6, 7], [10, 7], [14, 7]].map(([x, y]) => ({ type: 'officechair', x, y })),
      { type: 'scoreboard', x: 12, y: 1, title: 'FIRM BOARD',
        interact: { label: 'Billable Hours — Firm High Scores', action: 'high_scores' } },
      { type: 'bookshelf', x: 16, y: 1, full: () => true, label: 'FIRM LIBRARY',
        interact: { label: 'Firm Library — Rule Library', action: 'rules' } },
      { type: 'noticeboard', x: 4, y: 0 },
      { type: 'wallclock', x: 9, y: 0 },
      { type: 'coffeemachine', x: 1, y: 11 },
      { type: 'readingtable', x: 12, y: 11 },
      { type: 'plant', x: 1, y: 1 },
      { type: 'plant', x: 16, y: 11 },
    ],
    portals: [
      { x: 17, y: 6, label: 'Main Office', to: 'office', dest: { x: 12, y: 7 } },
      { x: 9, y: 12, label: 'Leave the Associates’ Floor — to the street', to: 'street', dest: { x: 4, y: 2 } },
    ],
    npcs: [],
  },

  // ------------------------------------------------------------------ STREET
  // Juris Avenue: buildings along the back row, a wide pavement, a two-lane
  // road for the driverless traffic, and a small park on the far side reached
  // by the crosswalk in front of the courthouse.
  street: {
    id: 'street',
    name: 'Juris Avenue',
    w: 44, h: 11,
    outdoor: true,
    spawn: { x: 4, y: 2 },
    crossing: { x0: 21, x1: 22, y0: 4, y1: 5 },
    traffic: [{ y: 4, dir: 1, speed: 3.4, cars: 3 }, { y: 5, dir: -1, speed: 2.9, cars: 3 }],
    tile(x, y) {
      if (y <= 3) return 'p';
      if (y <= 5) return x === 21 || x === 22 ? 'c' : 'a';
      if (y === 6) return 'p';
      if (inRect(x, y, 7, 8, 11, 9)) return 'o';
      if (y === 10 && x >= 2 && x <= 41) return 'd';
      if ((x === 21 || x === 22) && y >= 7) return 'd';
      if (inRect(x, y, 23, 7, 27, 9) || inRect(x, y, 31, 7, 35, 9)) return 'd';
      return (x * 7 + y * 13) % 4 === 0 ? ',' : '.';
    },
    props: [
      { type: 'bldg_tower', x: 2, y: 0 },
      { type: 'bldg_brick2', x: 8, y: 0 },
      { type: 'bldg_tudor', x: 10, y: 0 },
      { type: 'bldg_court', x: 16, y: 0 },
      { type: 'bldg_tavern', x: 27, y: 0 },
      { type: 'bldg_glass4', x: 32, y: 0 },
      { type: 'bldg_brick4', x: 36, y: 0 },
      { type: 'bldg_deco4', x: 40, y: 0 },
      { type: 'tree', x: 0, y: 2 },
      { type: 'lamppost', x: 8, y: 3 },
      { type: 'lamppost', x: 17, y: 3 },
      { type: 'lamppost', x: 26, y: 3 },
      { type: 'lamppost', x: 35, y: 3 },
      { type: 'lamppost', x: 43, y: 3 },
      { type: 'planter', x: 7, y: 1 },
      { type: 'planter', x: 15, y: 1 },
      { type: 'statue', x: 18, y: 1, variant: 'contemplation', title: COURT_PLAQUES.contemplation.title, text: COURT_PLAQUES.contemplation.text,
        interact: { label: COURT_PLAQUES.contemplation.title, action: 'court_plaque' } },
      { type: 'statue', x: 24, y: 1, variant: 'authority', title: COURT_PLAQUES.authority.title, text: COURT_PLAQUES.authority.text,
        interact: { label: COURT_PLAQUES.authority.title, action: 'court_plaque' } },
      { type: 'flag', x: 17, y: 1, outdoor: true },
      { type: 'flag', x: 25, y: 1, outdoor: true },
      { type: 'planter', x: 33, y: 1 },
      // The park.
      { type: 'fountain', x: 24, y: 7 },
      { type: 'gazebo', x: 32, y: 7 },
      { type: 'bench', x: 17, y: 9 },
      { type: 'bench', x: 28, y: 9 },
      { type: 'bench', x: 37, y: 9 },
      { type: 'lamppost', x: 20, y: 7 },
      { type: 'lamppost', x: 30, y: 9 },
      { type: 'lamppost', x: 13, y: 9 },
      ...[[1, 7], [3, 8], [5, 7], [13, 7], [15, 8], [18, 7], [29, 7], [38, 7], [40, 8], [42, 7], [0, 9], [43, 9], [6, 9], [12, 8]].map(([x, y]) => ({ type: 'tree', x, y })),
    ],
    portals: [
      { x: 4, y: 1, label: 'Hardsell & Firestone — Law Office', to: 'office', dest: { x: 6, y: 11 } },
      { x: 12, y: 1, label: 'The Tudor — Apartments', to: 'lobby', dest: { x: 4, y: 5 } },
      { x: 21, y: 1, label: 'Supreme Court of the United States', to: 'great_hall', dest: { x: 4, y: 17 } },
      { x: 29, y: 1, label: 'Shannon’s — Local Lounge', to: 'sidebar', dest: { x: 7, y: 11 } },
    ],
    npcs: [],
  },

  // ------------------------------------------------------------------- LOBBY
  // The Tudor's ground floor: mailboxes, a lift to the five apartment floors.
  lobby: {
    id: 'lobby',
    name: 'The Tudor — Lobby',
    w: 9, h: 7,
    walls: 'burgundy',
    spawn: { x: 4, y: 5 },
    tile(x, y) {
      if (inRect(x, y, 3, 2, 5, 5)) return 'r';
      return (x + y) % 2 ? 'm' : 'M';
    },
    props: [
      { type: 'elevator', x: 4, y: 0, interact: { label: 'Lift — Choose a Floor', action: 'elevator' } },
      { type: 'mailboxes', x: 1, y: 0, interact: { label: 'Mailboxes — Who Lives Here', action: 'directory' } },
      { type: 'sconce', x: 3, y: 0 },
      { type: 'sconce', x: 6, y: 0 },
      { type: 'plant', x: 1, y: 5 },
      { type: 'plant', x: 7, y: 1 },
      { type: 'floorlamp', x: 7, y: 5 },
    ],
    portals: [
      { x: 4, y: 6, label: 'Leave The Tudor — to the street', to: 'street', dest: { x: 12, y: 2 } },
    ],
    npcs: [
      // The building's robot security guard keeps the lobby and wishes you well.
      { id: 'tudor_guard', name: 'S.A.F.E., Robot Security Guard', x: 6, y: 3,
        look: { robotGuard: true }, icon: 'dot', talk: 'tudor_guard' },
    ],
  },

  // ----------------------------------------------------------------- HALLWAY
  // One corridor per floor (the floor number is the zone instance): two
  // apartment doors with name plates and the lift between them.
  hallway: {
    id: 'hallway',
    name: 'The Tudor — Hallway',
    w: 11, h: 5,
    walls: 'burgundy',
    spawn: { x: 5, y: 2 },
    tile(x, y) {
      if (y === 2 && x >= 1 && x <= 9) return 'r';
      return 'w';
    },
    props: [
      { type: 'aptdoor', x: 2, y: 0, side: 0, plate: '', interact: { label: (prop) => prop.hover || 'Apartment door', action: 'apt_door' } },
      { type: 'elevator', x: 5, y: 0, interact: { label: 'Lift — Choose a Floor', action: 'elevator' } },
      { type: 'aptdoor', x: 8, y: 0, side: 1, plate: '', interact: { label: (prop) => prop.hover || 'Apartment door', action: 'apt_door' } },
      { type: 'sconce', x: 3, y: 0 },
      { type: 'sconce', x: 7, y: 0 },
      { type: 'plant', x: 1, y: 3 },
      { type: 'plant', x: 9, y: 3 },
    ],
    portals: [],
    npcs: [],
  },

  // ---------------------------------------------------------------- APARTMENT
  apartment: {
    id: 'apartment',
    name: 'Your Apartment',
    w: 10, h: 9,
    walls: 'burgundy',
    spawn: { x: 4, y: 7 },
    tile(x, y) {
      if (inRect(x, y, 3, 3, 6, 5)) return 'r';
      return 'w';
    },
    props: [
      // The Better Mattress swaps the single bed for a 2×2 queen (kitchenette/stove pattern).
      { type: 'bed', x: 1, y: 1, visible: () => !homeHas('mattress'),
        interact: { label: 'Bed — Rest (restore Ethics)', action: 'rest' } },
      { type: 'bigbed', x: 1, y: 1, visible: () => homeHas('mattress'),
        interact: { label: 'Queen Bed — Rest (restore Ethics)', action: 'rest' } },
      { type: 'kitchenette', x: 5, y: 1, visible: () => !homeHas('kitchen'),
        interact: { label: 'Ramen Noodles — 5 gold / +5 Ethics', action: 'eat_ramen' } },
      { type: 'stove', x: 5, y: 1, visible: () => homeHas('kitchen'),
        interact: { label: 'Kitchen — Cook Meal (5 gold / +30 Ethics)', action: 'cook_meal' } },
      { type: 'fridge', x: 7, y: 1, visible: () => homeHas('kitchen') },
      { type: 'coffeemachine', x: 8, y: 1, owned: () => homeHas('coffee'),
        interact: { label: 'Coffee Machine', action: 'flavor_coffee' } },
      { type: 'wardrobe', x: 1, y: 5, expanded: () => homeHas('wardrobe_rack'), interact: { label: 'Wardrobe', action: 'wardrobe' } },
      { type: 'cabinet', x: 1, y: 4,
        interact: { label: 'Furniture Catalog', action: 'shop_apartment' } },
      { type: 'wallclock', x: 6, y: 0, visible: () => homeHas('homedesk') },
      { type: 'wallwindow', x: 3, y: 0, visible: () => homeHas('cityview') },
      { type: 'sofa', x: 4, y: 5, visible: () => homeHas('cityview'),
        interact: { label: 'Couch — Sit and Enjoy the City View', action: 'watch_tv' } },
      { type: 'plant', x: 1, y: 7 },
    ],
    portals: [
      { x: 4, y: 8, label: 'Leave the Apartment — to the hallway', to: 'hallway' },
    ],
    npcs: [
      // The adopted pet wanders the apartment once `adopt_pet` has run.
      { id: 'pet', get name() { return homePet()?.name || 'Pet'; }, x: 6, y: 6,
        look: () => ({ pet: homePet() }), talk: 'pet', wander: true, speed: 2,
        visible: () => !!homePet() },
    ],
  },
};
