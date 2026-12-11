// Zone definitions: floor tiles, props, portals, NPCs, and interaction nodes.
// The world is an office suite, apartment, the Supreme Court, Shannon’s lounge and
// the street that joins the buildings. Office portals lead to the partners'
// offices and conference room; every building door opens onto the street.
//
// Tile chars: 'w' wood  'r' rug  'm'/'M' marble  'p' pavement  'a' asphalt
//             'c' crosswalk  '.'/',' grass  'd' gravel path  'o' pond
//             'P' plaza paving  'f' raised floor  't' perforated cold-aisle grate
//             'x' void (never walkable; so are 'a' and 'o', see tileBlocked)
// Prop extras: `facing:'n'` (chairs/benches open toward the back wall),
// `screen:'n'` (desk monitors face the person seated north of the desk),
// `broken:()=>bool` (Liz's chair), `label` (bookshelf plaque).
// NPC extras: `seated:true`, `wander:true`, `look` may be a function.

import { hasUpgrade, state, persistenceMode, homeHas, homePet } from '../state.js';
import { CHIEF_JUSTICES, COURT_SECTIONS, COURT_PLAQUES } from '../data/court.js';
import { DISTRICT_COURT } from './district-court.js';
import { DC_LABELS, DC_FOOTER } from '../data/datacenter.js';
import { AVENUE_ROAD } from './avenue-road.js';
import { DINING_TABLES, KITCHEN_PASS } from '../steakhouse.js';
import { depositionRoles } from '../deposition.js';
import { SHANNONS_PLAQUE } from '../data/sidebar.js';

// The online firm has no computer in the main office: attorneys work from
// the Associates' Floor.
const onlineFirm = () => persistenceMode() === 'server';

const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Data center labels: a plaque, or a rack that reads as its own kind of machine.
const dcPlaque = (x, y, key, type = 'plaque') => ({ type, x, y, short: DC_LABELS[key].short, title: DC_LABELS[key].title, text: DC_LABELS[key].text, footer: DC_FOOTER, panel: true,
  interact: { label: DC_LABELS[key].title, action: 'read_plaque' } });
const rack = (x, y, kind, id) => ({ type: 'serverrack', x, y, kind, label: id, title: `${id} · ${DC_LABELS[kind].title}`, text: DC_LABELS[kind].text, footer: DC_FOOTER, panel: true,
  interact: { label: `${id} — ${DC_LABELS[kind].short}`, action: 'read_plaque' } });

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
  barbershop: {
    id: 'barbershop', name: 'Juris Barber Shop',
    w: 9, h: 9, walls: 'wood', spawn: { x: 4, y: 7 },
    tile(x, y) { return (x + y) % 2 ? 'm' : 'M'; },
    props: [
      { type: 'barbermirror', x: 3, y: 1 },
      { type: 'barberchair', x: 4, y: 3, interact: { label: 'Barber chair — preview a haircut · 100 gold', action: 'haircut' } },
      { type: 'benchv', x: 1, y: 4, facing: 'e' }, { type: 'plant', x: 7, y: 6 },
    ],
    portals: [{ x: 4, y: 8, label: 'Leave the barber shop — to Juris Avenue', to: 'street', dest: { x: 51, y: 6 } }],
    npcs: [{ id: 'juris_barber', name: 'Flo, Robot Barber', x: 5, y: 3, facing: -1, icon: 'dot', talk: 'barber',
      look: { robotBarber: true } }],
  },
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
      { x: 6, y: 11, label: 'Leave the Office — to the street', to: 'street', dest: { x: 4, y: 6 } },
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
      { type: 'scoreboard', x: 7, y: 1, board: 'depo', title: 'DEPOSITIONS',
        interact: { label: 'Deposition Board — Objections Caught', action: 'high_scores' } },
      { type: 'conftable', x: 4, y: 4,
        interact: { label: 'Conference Table — Deposition Practice', action: 'deposition' } },
      { type: 'clientchair', x: 3, y: 4 },
      { type: 'clientchair', x: 7, y: 4 },
      { type: 'clientchair', x: 4, y: 3 },
      { type: 'clientchair', x: 6, y: 3 },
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
    // The witness and opposing counsel sit on the far side of the table. Who
    // they are depends on the live deposition (defend or take), so name and
    // look are resolved when the room is built.
    npcs: [
      { id: 'depo_witness', name: () => `${depositionRoles(state.deposition).witness.name}, ${depositionRoles(state.deposition).witness.role}`, x: 4, y: 3, seated: true, facing: 1,
        look: () => depositionRoles(state.deposition).witness.look, icon: 'dot', talk: 'depo' },
      { id: 'depo_counsel', name: () => `${depositionRoles(state.deposition).counsel.name}, ${depositionRoles(state.deposition).counsel.role}`, x: 6, y: 3, seated: true, facing: -1,
        look: () => depositionRoles(state.deposition).counsel.look, icon: 'dot', talk: 'depo' },
      // The court reporter keeps the record from the west end of the table.
      { id: 'depo_reporter', name: 'S.T.E.N.O., Robot Court Reporter', x: 3, y: 4, seated: true, facing: 1,
        look: { robotReporter: true }, icon: 'dot', talk: 'depo_reporter' },
    ],
  },

  // ------------------------------------------------------------- COURT PLAZA
  // The forecourt of the Supreme Court: the whole west front with its
  // forty-four steps, the two seated statues, flagpoles, fountains and the
  // lawns either side. The avenue door opens here; the steps lead inside.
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
        type: 'bust', x: i % 2 ? 8 : 1, y: 2 + Math.floor(i / 2) * 2, short: chief.short, look: chief.look,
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
      { x: 4, y: 18, label: 'Leave the Court — down the steps to Juris Avenue', to: 'street', dest: { x: 21, y: 2 } },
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

  district_court: DISTRICT_COURT,

  // --------------------------------------------------------------- THE SIDEBAR
  steakhouse: {
    id: 'steakhouse', name: 'The Copper Grill — Steakhouse',
    w: 13, h: 11, walls: 'wood', spawn: { x: 6, y: 9 },
    light: { pool: '255,194,108', poolAlpha: 0.16, dark: 0.27, backdrop: ['#352626', '#120f12'] },
    tile(x, y) {
      if (y <= 2 && x >= 4 && x <= 8) return 'm';
      return (x >= 5 && x <= 7 && y > 3) ? 'r' : 'w';
    },
    props: [
      { type: 'grillpass', x: 5, y: 2 },
      { type: 'sconce', x: 2, y: 0 }, { type: 'sconce', x: 10, y: 0 },
      { type: 'drape', x: 2, y: 0 }, { type: 'drape', x: 10, y: 0 },
      { type: 'plant', x: 1, y: 3 }, { type: 'plant', x: 11, y: 3 },
      { type: 'grilltable', x: 1, y: 6 }, { type: 'grilltable', x: 11, y: 6 },
      ...DINING_TABLES.flatMap((booth) => {
        const interact = { label: `Booth ${booth.id} — Sit down for dinner`, action: 'steakhouse_booth' };
        return [
          { type: 'grillseat', ...booth.seat, tableId: booth.id, interact },
          { type: 'grilltable', ...booth.table, tableId: booth.id, interact },
        ];
      }),
    ],
    portals: [{ x: 6, y: 10, label: 'Leave the Copper Grill — to Juris Avenue', to: 'street', dest: { x: 38, y: 6 } }],
    npcs: [{ id: 'grill_waiter', name: 'Copper, the Robot Waiter', ...KITCHEN_PASS, look: { robotWaiter: true }, icon: 'dot', talk: 'grill_waiter' }],
  },

  sidebar: {
    id: 'sidebar', name: 'Shannon’s — Local Lounge',
    w: 14, h: 12, walls: 'green', spawn: { x: 7, y: 10 },
    tile(x, y) {
      if (inRect(x, y, 8, 4, 12, 10) || inRect(x, y, 1, 7, 5, 10)) return 'r';
      return 'w';
    },
    props: [
      { type: 'sidebarback', x: 2, y: 1 },
      // The brass plaque above the taps that explains the name.
      { type: 'goldplaque', x: 1, y: 0, short: SHANNONS_PLAQUE.short, title: SHANNONS_PLAQUE.title, subtitle: SHANNONS_PLAQUE.subtitle, text: SHANNONS_PLAQUE.text, footer: SHANNONS_PLAQUE.footer, panel: true,
        interact: { label: 'Brass Plaque — SHANNON’S', action: 'read_plaque' } },
      { type: 'sidebarcounter', x: 2, y: 3,
        interact: { label: 'B.A.R.T. — Order a Drink', action: 'bartender' } },
      { type: 'barstool', x: 2, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 4, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 6, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'scoreboard', x: 10, y: 1,
        interact: { label: 'Billable Hours — High Score Board', action: 'high_scores' } },
      { type: 'plant', x: 1, y: 6 },
      { type: 'plant', x: 12, y: 2 },
      { type: 'floorlamp', x: 1, y: 10 },
      // Two cabinets share one pocket of credits; the rugs stay open floor for the room chat.
      { type: 'arcade', game: 'dash', x: 8, y: 1,
        interact: { label: 'Briefcase Dash — Arcade Cabinet', action: 'arcade' } },
      { type: 'arcade', game: 'stack', x: 7, y: 1,
        interact: { label: 'Paper Stack — Arcade Cabinet', action: 'paperstack' } },
    ],
    portals: [{ x: 7, y: 11, label: 'Leave Shannon’s — to the street', to: 'street', dest: { x: 31, y: 6 } }],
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
      { x: 9, y: 12, label: 'Leave the Associates’ Floor — to the street', to: 'street', dest: { x: 4, y: 6 } },
    ],
    npcs: [],
  },

  // ------------------------------------------------------------------ STREET
  // Juris Avenue: buildings along the back row, a wide pavement, a two-lane
  // road for the driverless traffic, and a park on the far side reached by
  // the crosswalks. The Supreme Court is set back from the building line
  // behind its own plaza: rows 0–4 hold the whole west front, its forty-four
  // steps, fountains, flags and plaques, and open straight onto the pavement.
  street: {
    id: 'street',
    name: 'Juris Avenue',
    w: 80, h: 20,
    outdoor: true,
    spawn: { x: 4, y: 6 },
    crossings: [{ x0: 21, x1: 22, y0: 8, y1: 9 }, { x0: 50, x1: 51, y0: 8, y1: 9 }],
    traffic: { road: AVENUE_ROAD, count: 8, speed: 3.4 },
    tile(x, y) {
      if (y <= 4) {                                                   // the Court's plaza; nothing behind the other buildings
        if (x < 16 || x > 28) return 'x';
        const grass = (x * 7 + y * 13) % 4 === 0 ? ',' : '.';
        if (x > 26) return grass;                                     // the Court's east lawn keeps Shannon's clear of the fountain
        if ((x === 16 || x === 26) && y >= 2) return grass;
        if (x >= 20 && x <= 22 && y >= 2) return 'm';                 // the marble walk up to the steps
        return 'P';
      }
      if (AVENUE_ROAD.asphalt.has(y * 80 + x)) {
        return (x === 21 || x === 22 || x === 50 || x === 51) ? 'c' : 'a';
      }
      if (y <= 10 || x <= 1 || x >= 77) return 'p';
      if (inRect(x, y, 7, 12, 11, 13)) return 'o';                   // the pond
      if (inRect(x, y, 45, 15, 50, 18)) return 'o';                  // Holmes Lake
      if (y === 14 && x >= 2 && x <= 76) return 'd';                 // connects the old park to the food beds
      if (x >= 55 && (y === 18 || x === 76 || x === 55)) return 'd';
      if (y === 17 && x >= 4 && x <= 41) return 'd';                 // the south path
      if (y === 19 && x >= 40 && x <= 52) return 'd';                // lakeside promenade
      if ((x === 21 || x === 22) && y >= 11) return 'd';             // central walk
      if ((x === 50 || x === 51) && y >= 11 && y <= 13) return 'd';  // down from the second crosswalk
      if (x === 52 && y >= 11) return 'd';                           // east walk
      if ((x === 12 || x === 33) && y >= 14 && y <= 17) return 'd';  // connectors between the paths
      if (inRect(x, y, 23, 11, 27, 13) || inRect(x, y, 31, 11, 35, 13)) return 'd';
      return (x * 7 + y * 13) % 4 === 0 ? ',' : '.';
    },
    props: [
      { type: 'bldg_tower', x: 2, y: 4 },
      { type: 'bldg_brick2', x: 8, y: 4 },
      { type: 'bldg_tudor', x: 10, y: 4 },
      // The Supreme Court, set back behind its plaza.
      { type: 'bldg_court_plaza', x: 16, y: 0 },
      { type: 'statue', x: 18, y: 1, variant: 'contemplation', title: COURT_PLAQUES.contemplation.title, text: COURT_PLAQUES.contemplation.text,
        interact: { label: COURT_PLAQUES.contemplation.title, action: 'court_plaque' } },
      { type: 'statue', x: 24, y: 1, variant: 'authority', title: COURT_PLAQUES.authority.title, text: COURT_PLAQUES.authority.text,
        interact: { label: COURT_PLAQUES.authority.title, action: 'court_plaque' } },
      { type: 'flag', x: 17, y: 1, outdoor: true }, { type: 'flag', x: 25, y: 1, outdoor: true },
      { type: 'planter', x: 16, y: 1 }, { type: 'planter', x: 26, y: 1 },
      { type: 'fountain', x: 17, y: 2 }, { type: 'fountain', x: 24, y: 2 },
      { type: 'lamppost', x: 19, y: 2 }, { type: 'lamppost', x: 23, y: 2 },
      { type: 'tree', x: 16, y: 3 }, { type: 'tree', x: 26, y: 3 }, { type: 'tree', x: 28, y: 1 },
      { type: 'bench', x: 18, y: 4, facing: 'n' }, { type: 'bench', x: 23, y: 4, facing: 'n' }, { type: 'bench', x: 27, y: 4, facing: 'n' },
      { type: 'plaque', x: 17, y: 4, short: 'THE PLAZA', title: COURT_PLAQUES.plaza.title, text: COURT_PLAQUES.plaza.text, panel: true,
        interact: { label: COURT_PLAQUES.plaza.title, action: 'court_plaque' } },
      { type: 'plaque', x: 25, y: 4, short: 'THE LINES', title: COURT_PLAQUES.lines.title, text: COURT_PLAQUES.lines.text, panel: true,
        interact: { label: 'Where the Public Line Forms', action: 'court_plaque' } },
      { type: 'bldg_tavern', x: 29, y: 4 },
      { type: 'tree', x: 34, y: 5 }, { type: 'planter', x: 35, y: 5 },
      { type: 'bldg_steakhouse', x: 36, y: 4 },
      { type: 'bldg_deco4', x: 40, y: 4 },
      { type: 'tree', x: 0, y: 6 },
      { type: 'lamppost', x: 8, y: 7 },
      { type: 'lamppost', x: 15, y: 7 },
      { type: 'lamppost', x: 27, y: 7 },
      { type: 'lamppost', x: 35, y: 7 },
      { type: 'lamppost', x: 43, y: 7 },
      { type: 'planter', x: 7, y: 5 },
      { type: 'planter', x: 15, y: 5 },
      { type: 'planter', x: 33, y: 5 },
      // The park.
      { type: 'fountain', x: 24, y: 11 },
      { type: 'gazebo', x: 32, y: 11 },
      { type: 'bench', x: 17, y: 13 },
      { type: 'bench', x: 28, y: 13 },
      { type: 'bench', x: 37, y: 13 },
      { type: 'lamppost', x: 20, y: 11 },
      { type: 'lamppost', x: 30, y: 13 },
      { type: 'lamppost', x: 13, y: 13 },
      ...[[1, 11], [3, 12], [5, 11], [13, 11], [15, 12], [18, 11], [29, 11], [38, 11], [40, 12], [42, 11], [0, 13], [43, 13], [6, 13], [12, 12]].map(([x, y]) => ({ type: 'tree', x, y })),
      // Beyond the Data Center, the barber pole marks the last shop. A broad
      // stretch of sidewalk leads to the District Court just before the bend.
      { type: 'bldg_datacenter', x: 44, y: 4 },
      { type: 'bldg_barber', x: 50, y: 4 },
      { type: 'bldg_lqhq', x: 56, y: 4 },
      { type: 'bldg_district_court', x: 64, y: 4 },
      { type: 'lamppost', x: 65, y: 5 },
      { type: 'tree', x: 63, y: 6 }, { type: 'tree', x: 62, y: 5 },
      { type: 'lamppost', x: 60, y: 7 }, { type: 'lamppost', x: 71, y: 5 },
      { type: 'planter', x: 49, y: 5 }, { type: 'planter', x: 54, y: 5 },
      { type: 'tree', x: 55, y: 6 },
      { type: 'lamppost', x: 52, y: 7 },
      // Raised food beds along the perimeter path, with space to walk between rows.
      ...[57, 62, 67, 72].flatMap(x => [12, 16].map(y => {
        const beans = y === 12;
        return { type: 'foodbed', x, y, crop: beans ? 'beans' : 'greens', title: beans ? 'Climbing beans' : 'Leafy greens',
          text: beans ? 'Bean vines climb the trellises toward the dome light. Pods hang above the soil where they can be picked by hand.' : 'Rows of butter lettuce and dark kale grow in raised soil beds along the lake path.',
          interact: { label: beans ? 'Inspect the bean trellis' : 'Inspect the leafy greens', action: 'read_plaque' } };
      })),
      // Holmes Lake.
      { type: 'bench', x: 44, y: 13 }, { type: 'bench', x: 47, y: 13 },
      { type: 'lamppost', x: 44, y: 16 }, { type: 'lamppost', x: 51, y: 16 }, { type: 'lamppost', x: 53, y: 12 },
      // The south lawn.
      { type: 'bench', x: 9, y: 15, facing: 'n' }, { type: 'bench', x: 24, y: 15, facing: 'n' },
      { type: 'bench', x: 10, y: 18, facing: 'n' }, { type: 'bench', x: 30, y: 18, facing: 'n' },
      { type: 'lamppost', x: 8, y: 16 }, { type: 'lamppost', x: 20, y: 16 }, { type: 'lamppost', x: 34, y: 16 },
      ...[[3, 15], [5, 15], [16, 15], [18, 15], [25, 15], [27, 15], [36, 15], [38, 15], [24, 18], [26, 18]].map(([x, y]) => ({ type: 'flowerbed', x, y })),
      { type: 'newsstand', x: 13, y: 15 },
      ...[[1, 18], [3, 19], [6, 19], [14, 19], [17, 18], [25, 19], [29, 18], [36, 19], [39, 18], [43, 12], [43, 18], [44, 11], [47, 11], [54, 11], [55, 13], [55, 17], [54, 19]].map(([x, y]) => ({ type: 'tree', x, y })),
    ],
    portals: [
      { x: 4, y: 5, label: 'Hardsell & Firestone — Law Office', to: 'office', dest: { x: 6, y: 11 } },
      { x: 12, y: 5, label: 'The Tudor — Apartments', to: 'lobby', dest: { x: 4, y: 5 } },
      { x: 21, y: 1, label: 'Supreme Court of the United States — up the steps', to: 'great_hall', dest: { x: 4, y: 17 } },
      { x: 31, y: 5, label: 'Shannon’s — Local Lounge', to: 'sidebar', dest: { x: 7, y: 11 } },
      { x: 38, y: 5, label: 'Enter the steakhouse', to: 'steakhouse', dest: { x: 6, y: 9 } },
      { x: 46, y: 5, label: 'Juris Data Center', to: 'datacenter', dest: { x: 9, y: 13 } },
      { x: 51, y: 5, label: 'Enter the barber shop', to: 'barbershop', dest: { x: 4, y: 7 } },
      { x: 59, y: 5, label: 'LQ HQ — LegalQuants', to: 'lq_hq', dest: { x: 6, y: 9 } },
      { x: 68, y: 5, label: 'Enter District Court', to: 'district_court', dest: { x: 12, y: 20 } },
    ],
    npcs: [],
  },

  // LQ HQ: the LegalQuants startup office. The big screen frames the live LQ
  // Globe page; every workstation opens the same terminal.
  lq_hq: {
    id: 'lq_hq', name: 'LQ HQ — LegalQuants',
    w: 14, h: 11, walls: 'graphite', spawn: { x: 6, y: 9 },
    light: { pool: '0,255,65', poolAlpha: 0.08, dark: 0.38, backdrop: ['#0b1a12', '#04080a'] },
    tile(x, y) { return inRect(x, y, 10, 7, 13, 9) ? 'r' : 'w'; },
    props: [
      { type: 'megascreen', x: 4, y: 0, interact: { label: 'The big screen — LQ Globe, live', action: 'lq_globe' } },
      ...[2, 5, 8].flatMap((x) => [3, 6].map((y) => ({ type: 'desk', x, y, screen: 'n', monitors: () => 1,
        interact: { label: 'Workstation — find the LegalQuants', action: 'lq_terminal' } }))),
      ...[2, 3, 5, 6, 8, 9].flatMap((x) => [2, 5].map((y) => ({ type: 'clientchair', x, y }))),
      { type: 'coffeemachine', x: 11, y: 1, owned: () => true, interact: { label: 'Cold brew on tap', action: 'flavor_coffee' } },
      { type: 'fridge', x: 12, y: 1 },
      { type: 'plant', x: 1, y: 1 }, { type: 'plant', x: 13, y: 4 }, { type: 'plant', x: 1, y: 6 },
      { type: 'pingpong', x: 1, y: 8 },
      { type: 'sofa', x: 10, y: 8 },
      { type: 'beanbag', x: 12, y: 7, color: '#2a7a4a' }, { type: 'beanbag', x: 13, y: 9, color: '#4a2a6a' },
    ],
    portals: [{ x: 6, y: 10, label: 'Leave LQ HQ — to Juris Avenue', to: 'street', dest: { x: 59, y: 6 } }],
    npcs: [
      { id: 'lq_concierge', name: 'Q.U.B.I.T., Robot Concierge', x: 11, y: 4, facing: -1, icon: 'dot', talk: 'lq_concierge', look: { robotConcierge: true } },
      { id: 'lq_engineer_a', name: 'Priya, Data Engineer', x: 3, y: 2, seated: true, facing: 1, icon: 'dot', talk: 'staff_note',
        note: 'Every dot on the big screen is a LegalQuants member or a meetup. The terminal only shows the ones you have found: press D in the globe and type find lq in a city.',
        look: { suit: '#2b3a4a', shirt: '#dfe9e2', tie: '#2b3a4a', skin: 3, hair: 1, hairStyle: 6 } },
      { id: 'lq_engineer_b', name: 'Theo, Globe Developer', x: 9, y: 5, seated: true, facing: -1, icon: 'dot', talk: 'staff_note',
        note: 'The globe is three.js in one HTML file, open source under Apache-2.0. In here it runs in arcade mode, so it makes no outside calls from your browser.',
        look: { suit: '#1f2a2a', shirt: '#f1efe6', tie: '#3f6f5a', skin: 2, hair: 2, hairStyle: 3, glasses: true } },
    ],
  },

  // ------------------------------------------------------------- DATA CENTER
  // A walkable model of the building that serves an AI judge: two cold aisles
  // of GPU, storage and network racks, cooling units along the walls, the
  // batteries by the door, and a plaque beside every kind of machine.
  datacenter: {
    id: 'datacenter',
    name: 'Juris Data Center',
    w: 19, h: 15,
    walls: 'steel',
    light: { pool: '120,170,255', poolAlpha: 0.14, dark: 0.6, backdrop: ['#111a2c', '#070a10'] },
    spawn: { x: 9, y: 13 },
    tile(x, y) { return (y === 4 || y === 9) && x >= 4 && x <= 14 ? 't' : 'f'; },
    props: [
      ...[1, 5, 9, 13].map((x, i) => ({ type: 'wallservices', x, y: 0, kind: i % 2 ? 'pipes' : 'cables',
        title: DC_LABELS[i % 2 ? 'water' : 'fibre'].title, text: DC_LABELS[i % 2 ? 'water' : 'fibre'].text, footer: DC_FOOTER, panel: true,
        interact: { label: DC_LABELS[i % 2 ? 'water' : 'fibre'].title, action: 'read_plaque' } })),
      { type: 'crac', x: 3, y: 1 }, { type: 'crac', x: 9, y: 1 }, { type: 'crac', x: 1, y: 4 }, { type: 'crac', x: 1, y: 9 },
      { type: 'ups', x: 16, y: 1 }, { type: 'ups', x: 17, y: 1 },
      ...[3, 5, 8, 10].map((y) => ({ type: 'pdu', x: 15, y })),
      ...[3, 5].flatMap((y) => [
        ...[4, 5, 6, 7, 8].map((x, i) => rack(x, y, 'gpu', `GPU-${y === 3 ? 'A' : 'B'}${i + 1}`)),
        ...[10, 11, 12, 13, 14].map((x, i) => rack(x, y, 'gpu', `GPU-${y === 3 ? 'C' : 'D'}${i + 1}`)),
      ]),
      ...[8, 10].flatMap((y) => [
        ...[4, 5, 6, 7, 8].map((x, i) => rack(x, y, 'gpu', `GPU-${y === 8 ? 'E' : 'F'}${i + 1}`)),
        ...[10, 11, 12].map((x, i) => rack(x, y, 'storage', `STO-${y === 8 ? 'A' : 'B'}${i + 1}`)),
        ...[13, 14].map((x, i) => rack(x, y, 'network', `NET-${y === 8 ? 'A' : 'B'}${i + 1}`)),
      ]),
      dcPlaque(5, 2, 'fibre'), dcPlaque(12, 2, 'water'), dcPlaque(16, 2, 'ups'),
      dcPlaque(16, 4, 'coldaisle'), dcPlaque(3, 6, 'hotaisle'), dcPlaque(9, 6, 'gpupod'),
      dcPlaque(3, 8, 'crac'), dcPlaque(16, 9, 'pdu'),
      dcPlaque(6, 11, 'inference'), dcPlaque(12, 11, 'holmes'),
      dcPlaque(7, 12, 'welcome'), dcPlaque(16, 12, 'fire'), dcPlaque(3, 13, 'redundancy'),
      { type: 'suppression', x: 17, y: 12 },
      { type: 'consoledesk', x: 12, y: 13, title: DC_LABELS.console.title, text: DC_LABELS.console.text, footer: DC_FOOTER, panel: true, console: true,
        interact: { label: 'Operations Console — the code that runs LawScape', action: 'ops_console' } },
    ],
    portals: [{ x: 9, y: 14, label: 'Leave the Data Center — to Juris Avenue', to: 'street', dest: { x: 46, y: 6 } }],
    npcs: [
      { id: 'dc_tech', name: 'W.A.T.T., Robot Facilities Technician', x: 11, y: 13, look: { robotTech: true }, icon: 'dot', talk: 'dc_tech', wander: true, speed: 2 },
    ],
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
      { x: 4, y: 6, label: 'Leave The Tudor — to the street', to: 'street', dest: { x: 12, y: 6 } },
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
      { type: 'sofa', x: 4, y: 5, facing: 'n', visible: () => homeHas('cityview'),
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

// Which way a seat on this tile faces: 'n' means the sitter looks toward the
// back wall (the bench, the judge), so the figure is drawn from behind.
// Only gallery seating turns the sitter round; chairs at desks and tables keep the side view.
const SEAT_TYPES = new Set(['bench', 'benchv', 'pressbench', 'chairrow']);
export function seatFacingAt(zone, x, y) {
  for (const prop of zone?.props || []) {
    if (!SEAT_TYPES.has(prop.type) || !prop.facing) continue;
    if (prop.visible && !prop.visible()) continue;
    const w = prop.type === 'bench' ? 2 : 1;
    const h = prop.type === 'benchv' || prop.type === 'pressbench' ? 2 : 1;
    if (x >= prop.x && x < prop.x + w && y >= prop.y && y < prop.y + h) return prop.facing;
  }
  return null;
}
