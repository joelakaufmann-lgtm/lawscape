import { firmLift, firmFloor } from '../data/firm.js';
// Zone definitions: floor tiles, props, portals, NPCs, and interaction nodes.
// The world is an office suite, apartment, the Supreme Court of Mars, Shannon’s lounge and
// the street that joins the buildings. The firm elevator serves the partners’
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

import { hasUpgrade, state, persistenceMode, homeHas, homeButlerName, homePet, homeFish, homeDiploma, homeSpeakerTrack } from '../state.js';
import { CHIEF_JUSTICES, COURT_SECTIONS, COURT_PLAQUES } from '../data/court.js';
import { MARS_JUSTICES } from '../data/mars-court.js';
import { hallTile, SHELVES } from './reading-hall.js';
import { DISTRICT_COURT } from './district-court.js';
import { QUICKSHIP, ROVER_CREW } from '../data/rover.js';
import { DC_LABELS, DC_FOOTER } from '../data/datacenter.js';
import { EAST_GARDEN, EAST_DOORS, EAST_ZONES, widgetLift, correspondent } from './east.js';
import { AVENUE_ROAD } from './avenue-road.js';
import { DINING_TABLES, DINING_SEATS, KITCHEN_PASS } from '../steakhouse.js';
import { depositionRoles } from '../deposition.js';
import { AVENUE_WIDTH, BEACH_START, beachTile, STREET_BEDS } from './landscape.js';
import { plantShape } from './planting.js';
import { LQ_FLOORS } from '../data/legalquants.js';
import { LQ_LOBBY, LQ_LAB, LQ_CONFERENCE, LQ_REGULATORY, LQ_LANDING } from './lq-lobby.js';
import { SHANNONS_PLAQUE } from '../data/sidebar.js';

// The online firm has no computer in the lobby: attorneys work from
// the Associates' Floor.
const onlineFirm = () => persistenceMode() === 'server';

function stereo(x, y, home = false) {
  const device = home ? 'apartment_speakers' : 'associates_speakers';
  return {
    type: 'speakers', device, x, y,
    visible: () => home ? homeHas(device) : hasUpgrade(device),
    on: () => (home ? homeSpeakerTrack() : state.listening[device]) !== 'off',
    interact: { label: 'Speakers · Choose music', action: 'speakers', standAt: {x: x-1, y} },
  };
}

const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Data center labels: a plaque, or a rack that reads as its own kind of machine.
const dcPlaque = (x, y, key, type = 'plaque') => ({ type, x, y, short: DC_LABELS[key].short, title: DC_LABELS[key].title, text: DC_LABELS[key].text, footer: DC_FOOTER, panel: true,
  interact: { label: DC_LABELS[key].title, action: 'read_plaque' } });
const rack = (x, y, kind, id) => ({ type: 'serverrack', x, y, kind, label: id, title: `${id} · ${DC_LABELS[kind].title}`, text: DC_LABELS[kind].text, footer: DC_FOOTER, panel: true,
  interact: { label: `${id} — ${DC_LABELS[kind].short}`, action: 'read_plaque' } });

// Tiles nobody can stand on: void, the road (cars only) and open water.
export function tileBlocked(ch) { return ch === 'x' || ch === 'a' || ch === 'o'; }

// Courtroom plaques: a museum plaque (or a column or rail that carries one)
// explaining a lettered section of the Supreme Court of Mars's seating chart.
const courtPlaque = (x, y, key, type = 'plaque') => {
  const s = COURT_SECTIONS[key];
  return { type, x, y, section: s.letter, short: s.title, title: `${s.letter ? `${s.letter}. ` : ''}${s.title}`, text: s.text,
    interact: { label: `${s.title}${s.letter ? ` — ${s.letter}` : ''}`, action: 'court_plaque' } };
};
// The Clerk's and the Marshal's desks at either end of the bench.
const courtDesk = (x, y, key) => ({ ...courtPlaque(x, y, key, 'clerkcounter'), screen: 'n' });

export const ZONES = {
  ...EAST_ZONES,
  tailor: {
    id:'tailor', name:'Tailor', w:9, h:9, walls:'burgundy', spawn:{x:4,y:7},
    tile(){return 'w';},
    props:[
      {type:'benchv',x:1,y:4,facing:'e'}, {type:'plant',x:7,y:6},
      {type:'tierack',x:1,y:3,interact:{label:'Tie shop · Ties and bow ties',action:'ties',standAt:{x:2,y:3}}},
      {type:'wardrobe',x:1,y:8,expanded:()=>true,interact:{label:'Wardrobe · Your clothes',action:'wardrobe',standAt:{x:2,y:8}}},
      {type:'hatstand',x:7,y:3,interact:{label:'Hat rack · Try on hats',action:'hat_rack',standAt:{x:6,y:4}}},
      {type:'barbermirror',x:3,y:1,interact:{label:'Try on a suit · 100 gold',action:'tailoring',standAt:{x:4,y:3}}},
    ],
    npcs:[{id:'tailor',name:'Hem, Tailor',x:5,y:3,facing:-1,icon:'dot',talk:'tailoring',look:{robotTailor:true}}],
    portals:[{x:4,y:8,label:'Leave Tailor',to:'street',dest:{x:9,y:6}}],
  },
  depot: {
    id:'depot', name:'Shipping Depot', owner:QUICKSHIP, w:9,h:7,walls:'graphite',spawn:{x:4,y:5},
    tile(){return 'f';},
    props:[
      {type:'dispatchcounter',x:3,y:2,plate:'Shipping Department',interact:{label:'Shipping Department · Browse the Shipping Depot catalog',action:'shop_apartment',standAt:{x:4,y:3}}},
      {type:'freight',x:7,y:2}, {type:'freight',x:7,y:3},
    ],
    npcs:[ROVER_CREW.driver],
    portals:[{x:4,y:6,label:'Leave Shipping Depot',to:'street',dest:{x:54,y:6}}],
  },
  barbershop: {
    id: 'barbershop', name: 'Juris Barber Shop',
    w: 9, h: 9, walls: 'wood', spawn: { x: 4, y: 7 },
    tile(x, y) { return (x + y) % 2 ? 'm' : 'M'; },
    props: [
      { type: 'barbermirror', x: 3, y: 1 },
      { type: 'barberchair', x: 4, y: 3, interact: { label: 'Barber chair — preview a haircut · 100 gold', action: 'haircut' } },
      { type: 'benchv', x: 1, y: 4, facing: 'e', interact:{label:'Sit on the waiting bench',action:'sit',standAt:{x:2,y:5}} },
      { type: 'plant', x: 1, y: 8 },
    ],
    portals: [{ x: 4, y: 8, label: 'Leave the barber shop — to The Judicial Dome', to: 'street', dest: { x: 51, y: 6 } }],
    npcs: [{ id: 'juris_barber', name: 'Flo, Robot Barber', x: 5, y: 3, facing: -1, icon: 'dot', talk: 'barber',
      look: { robotBarber: true } }],
  },
  // ------------------------------------------------------------------ OFFICE
  office: {
    id: 'office',
    name: '1 · Law Office Lobby',
    w: 14, h: 12,
    walls: 'wood',
    spawn: { x: 6, y: 10 },
    tile(x, y) {
      if (inRect(x, y, 4, 3, 8, 6)) return 'r';
      return 'w';
    },
    props: [
      firmLift('office'),
      {type:'firmdirectory',x:10,y:4,interact:{label:'Floor directory · Walk to elevator',
        action:'firm_lift',standAt:firmFloor('office').landing}},
      { type: 'desk', x: 6, y: 1, visible: () => !onlineFirm(),
        tier: () => (hasUpgrade('subscription') ? 1 : 0),
        monitors: () => (hasUpgrade('monitor') ? 2 : 1),
        phone: () => hasUpgrade('work_phone'),
        interact: { label: 'Your Computer — BarMail', action: 'email' } },
      { type: 'floorsign', x: 6, y: 1, text: 'WORKSTATIONS', visible: onlineFirm,
        interact: { label: 'Workstations are on the Associates’ Floor', action: 'go_associates' } },
      { type: 'caseboard', x: 2, y: 1,
        interact: { label: 'Case Board — Your Record', action: 'record' } },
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
      { type: 'coffeemachine', x: 9, y: 1, owned: () => true, visible: () => hasUpgrade('espresso'),
        interact: { label: 'Espresso Machine — +5 Ethics, sobers you up', action: 'espresso', standAt: { x: 9, y: 2 } } },
      { type: 'plant', x: 1, y: 6, visible: () => hasUpgrade('houseplants') },
      { type: 'plant', x: 4, y: 1, visible: () => hasUpgrade('houseplants') },
      { type: 'fridge', x: 1, y: 5, stocked: () => true, visible: () => hasUpgrade('snack_fridge'),
        interact: { label: 'Snack Fridge — grab a snack (+8 Ethics)', action: 'snack' } },
    ],
    portals: [
      { x: 13, y: 7, label: 'Side entrance · Associates’ Floor', station: 'Associates’ Floor', to: 'associates', dest: { x: 16, y: 6 } },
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
    name: '4 · Jim Hardsell’s Office',
    w: 10, h: 8,
    walls: 'navy',
    spawn: { x: 5, y: 6 },
    tile(x, y) {
      if (inRect(x, y, 3, 3, 6, 5)) return 'r';
      return 'w';
    },
    props: [
      firmLift('corner_office'),
      { type: 'wallwindow', x: 1, y: 0 },
      { type: 'wallwindow', x: 3, y: 0 },
      { type: 'wallwindow', x: 5, y: 0 },
      { type: 'executivedesk', x: 3, y: 3, nameplate: true, screen: 'n' },
      ...[ [4,2],[3,5],[6,5] ].map(([x,y])=>({type:y===2?'officechair':'clientchair',x,y,
        facing:y===2?'s':'n',interact:{label:'Sit down',action:'glare'}})),
      { type: 'safe', x: 1, y: 5, empty: () => state.moneybagsStolen,
        interact: { label: 'Mr. Hardsell’s Safe — Client Gold', action: 'moneybags_safe' } },
      { type: 'barcart', x: 6, y: 1,
        interact: { label: 'Bar Cart — Decanter and Glass', action: 'whiskey' } },
      { type: 'filecabinet', x: 1, y: 3,
        interact: { label: 'File Cabinet — Restricted Matter', action: 'conflict_files' } },
    ],
    portals: [],
    npcs: [
      { id: 'jim', name: 'Jim Hardsell, Managing Partner', x: 4, y: 2, seated: true,
        look: { suit: '#2b2b33', gender: 'male', skin: 4, hair: 3, hairStyle: 0, eye: 0 },
        icon: 'dot', talk: 'jim' },
    ],
  },

  // ----------------------------------------------------------- LINDA OFFICE
  linda_office: {
    id: 'linda_office',
    name: '3 · Linda Firestone’s Office',
    w: 9, h: 8,
    walls: 'burgundy',
    spawn: { x: 4, y: 6 },
    tile(x, y) {
      if (inRect(x, y, 2, 3, 6, 5)) return 'r';
      return 'w';
    },
    props: [
      firmLift('linda_office'),
      { type: 'wallwindow', x: 1, y: 0 },
      { type: 'wallwindow', x: 3, y: 0 },
      { type: 'wallwindow', x: 5, y: 0 },
      { type: 'executivedesk', x: 3, y: 3, nameplate: true, screen: 'n' },
      { type: 'officechair', x: 4, y: 2 },
      ...[3,5].map(x=>({type:'clientchair',x,y:5,facing:'n',interact:{label:'Sit across from Linda',action:'sit',standAt:{x,y:6}}})),
      { type: 'plant', x: 1, y: 5 },
      { type: 'zengarden', x: 1, y: 3,
        interact: { label: 'Zen Garden — Rake the Sand', action: 'zen_garden' } },
      { type: 'treadmill', x: 7, y: 4,
        interact: { label: 'Walking Treadmill — Linda’s', action: 'treadmill' } },
    ],
    portals: [],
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
    name: '2 · Conference Room',
    w: 11, h: 9,
    walls: 'green',
    spawn: { x: 5, y: 7 },
    tile(x, y) {
      if (inRect(x, y, 3, 3, 7, 6)) return 'r';
      return 'w';
    },
    props: [
      firmLift('conference_room'),
      { type:'filecabinet', x:1, y:5, study:true,
        interact:{label:'Review file · Objections',action:'review_objections',standAt:{x:2,y:5}} },
      { type:'exhibits',x:2,y:1,session:()=>state.deposition,
        interact:{label:'Conference display · Exhibits',action:'exhibit_tv',standAt:{x:4,y:2}} },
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
      { type: 'plant', x: 10, y: 7 },
    ],
    portals: [],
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
  // The forecourt of the Supreme Court of Mars: the whole west front with its
  // forty-four steps, the two seated statues, flagpoles, fountains and the
  // lawns either side. The avenue door opens here; the steps lead inside.
  // -------------------------------------------------------------- GREAT HALL
  // The Supreme Court of Mars's entrance hall: a double row of marble columns, busts
  // of the former Chief Justices along the walls, and the bronze doors into
  // the courtroom. Every bust and plaque reads aloud.
  great_hall: {
    id: 'great_hall',
    name: 'Supreme Court of Mars — Great Hall',
    w: 9, h: 19,
    walls: 'marble',
    spawn: { x: 4, y: 17 },
    tile(x) { return x >= 3 && x <= 5 ? 'm' : 'M'; },
    props: [
      { type: 'bronzedoors', x: 3, y: 0 },
      { type: 'sconce', x: 1, y: 0 },
      { type: 'sconce', x: 7, y: 0 },
      ...CHIEF_JUSTICES.map((chief, i) => ({
        type: 'bust', justiceId: chief.justiceId, x: i % 2 ? 8 : 1, y: 2 + Math.floor(i / 2) * 2, short: chief.short, look: chief.look,
        title: `${chief.name}, Chief Justice ${chief.years}`, text: [chief.note],
        interact: { label: `Talk to ${chief.name} (${chief.years})`, action: 'court_plaque' },
      })),
      // Stagger the near colonnade so no pillar shares a screen column with a bust.
      ...[3, 6, 9, 12, 15].flatMap((y) => [{ type: 'marblecolumn', x: 2, y:y-y%2 }, { type: 'marblecolumn', x: 6, y }]),
      { type: 'plaque', x: 2, y: 17, short: 'THE BUILDING', title: COURT_PLAQUES.building.title, text: COURT_PLAQUES.building.text, panel: true,
        interact: { label: COURT_PLAQUES.building.title, action: 'court_plaque' } },
      { type: 'clerkcounter', x: 6, y: 17, title: COURT_PLAQUES.lines.title, text: COURT_PLAQUES.lines.text, panel: true,
        interact: { label: 'Information Desk — Oral argument and visiting the Court', action: 'court_information' } },
    ],
    portals: [
      { x: 4, y: 1, label: 'Enter the Courtroom', to: 'courtroom', dest: { x: 12, y: 19 } },
      { x: 4, y: 18, label: 'Leave the Court — down the steps to The Judicial Dome', to: 'street', dest: { x: 21, y: 2 } },
    ],
    npcs: [],
  },

  // --------------------------------------------------------------- COURTROOM
  // Laid out like the Supreme Court of Mars's courtroom (SCOTUSblog's seating chart,
  // sections A–H): the nine-seat bench under red drapes, the Clerk and the
  // Marshal at either end, counsel tables and the lectern, press to the left,
  // the justices' guests to the right, the bar section, then the brass rail
  // and the public gallery.
  courtroom: {
    id: 'courtroom',
    name: 'Supreme Court of Mars — Courtroom',
    w: 24, h: 21,
    walls: 'marble',
    spawn: { x: 12, y: 19 },
    tile(x, y) {
      if (y <= 14 || (x >= 11 && x <= 13)) return 'm';
      return 'M';
    },
    props: [
      ...[6, 8, 10, 12, 14, 16].map((x) => ({ type: 'drape', x, y: 0 })),
      { type:'entry',x:20,y:0,plate:'Chambers' },
      { type: 'scotusbench', x: 8, y: 1, seats: MARS_JUSTICES,
        interact: { label: 'Meet the justices', action: 'judge', standAt: { x: 12, y: 3 } } },
      courtDesk(4, 2, 'B'),
      courtDesk(18, 2, 'C'),
      ...[3, 8, 13, 18].flatMap((y) => (y === 13 ? [] : [{ type: 'marblecolumn', x: 1, y }]).concat({ type: 'marblecolumn', x: 23, y })),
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
      { x:21,y:1,station:'Judge’s Chambers',label:'Right door · Judge’s Chambers',to:'supreme_chambers',dest:{x:8,y:12} },
    ],
    npcs: [
      correspondent('iris',3,7),
      { id: 'derek_balam', name: 'Derek Balam, Bailiff', x: 18, y: 4,
        look: { suit: '#1f3a5f', shirt: '#c8d8e6', tie: '#34363c', skin: 3, hair: 6, hairStyle: 6, eye: 0, facialHair: 2, faceShape: 1, silhouette: 'relaxed', outfit: 'trousers', badge: true },
        icon: 'dot', talk: 'bailiff' },
    ],
  },

  supreme_chambers:{
    id:'supreme_chambers',name:'Supreme Court of Mars — Judge’s Chambers',
    w:17,h:14,walls:'wood',spawn:{x:8,y:12},
    tile(x,y){return inRect(x,y,3,3,14,10)?'r':'w';},
    light:{pool:'255,207,119',poolAlpha:.14,dark:.25},
    props:[
      {type:'justice_shelves',x:0,y:7,interact:{label:'Supreme Court library',action:'justice_library',standAt:{x:2,y:9}}},
      {type:'plant',x:1,y:1},{type:'plant',x:15,y:2},{type:'plant',x:2,y:11},
      {type:'chesterfield_side',x:1,y:4},{type:'mahogany',x:3,y:5},
      {type:'chesterfield',x:6,y:1},{type:'chesterfield',x:11,y:1},
      {type:'floorlamp',x:1,y:8},{type:'floorlamp',x:10,y:1},{type:'floorlamp',x:15,y:5},
      {type:'boardtable',x:6,y:6},
      ...[6,8,10].flatMap(x=>[5,8].map(y=>({type:'clientchair',x,y,facing:y===5?'s':'n',
        interact:{label:'Take a seat in chambers',action:'sit',standAt:{x,y:y===5?4:9}}}))),
      {type:'mahogany',x:14,y:8},{type:'plant',x:15,y:11},
    ],
    portals:[{x:8,y:13,to:'courtroom',label:'Return to the Supreme Court',station:'Return to court',dest:{x:21,y:2}}],
    npcs:[],
  },

  district_court: DISTRICT_COURT,

  // --------------------------------------------------------------- THE SIDEBAR
  steakhouse: {
    id: 'steakhouse', name: 'Mothership Cafe',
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
      ...DINING_TABLES.map(booth=>({
        type:'grilltable', x:Math.min(booth.table.x, DINING_SEATS.find(s=>s.id===booth.id+4).table.x),
        y:booth.table.y,tableId:booth.id,
        interact:{label:'Table '+booth.id+' · Dine at Mothership',action:'steakhouse_booth',standAt:booth.seat},
      })),
      ...DINING_SEATS.map(({id,seat})=>({
        type:'grillseat', ...seat, tableId:id,facing:'n',
        interact:{label:'Table '+((id-1)%4+1)+' · Take a seat', action:'steakhouse_booth',standAt:seat},
      })),
    ],
    portals: [{ x: 6, y: 10, label: 'Leave Mothership Cafe — to The Judicial Dome', to: 'street', dest: { x: 38, y: 6 } }],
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
      { type: 'dedication', x: 1, y: 0, short: SHANNONS_PLAQUE.short, title: SHANNONS_PLAQUE.title, subtitle: SHANNONS_PLAQUE.subtitle, text: SHANNONS_PLAQUE.text, footer: SHANNONS_PLAQUE.footer, panel: true,
        interact: { label: 'Brass Plaque — SHANNON’S', action: 'read_plaque',standAt:{x:1,y:2} } },
      { type: 'sidebarcounter', x: 2, y: 3,
        interact: { label: 'B.A.R.T. — Order a Drink', action: 'bartender' } },
      { type: 'barstool', x: 2, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 4, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barstool', x: 6, y: 5, interact: { label: 'Bar Stool — Take a Seat', action: 'sidebar_sit' } },
      { type: 'barboard', x: 11, y: 0,
        interact: { label: 'Billable Hours — High Score Board', action: 'high_scores',standAt:{x:11,y:2} } },
      { type: 'jukebox', device: 'jukebox', x: 10, y: 1, on: () => state.listening.jukebox !== 'off',
        interact: { label: 'Shannon’s Jukebox · Free play', action: 'jukebox', standAt: {x:10,y:2} } },
      { type: 'plant', x: 1, y: 6 },
      { type: 'plant', x: 12, y: 2 },
      { type: 'floorlamp', x: 1, y: 10 },
      { type:'lamptable',x:8,y:5 },
      { type:'chesterfield',x:9,y:5,seat:{x:10,y:5},
        interact:{label:'Sit on the leather sofa',action:'sidebar_sit',standAt:{x:10,y:6}} },
      { type:'chesterfield_side',x:8,y:6,seat:{x:8,y:7},
        interact:{label:'Sit on the leather sofa',action:'sidebar_sit',standAt:{x:9,y:7}} },
      { type:'dartboard',x:1,y:8,interact:{label:'Play darts — three throws',action:'darts',standAt:{x:2,y:8}} },
      // The two cabinets share one pocket of credits.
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
      ...['A','B'].flatMap((row,i)=>[2,5,8,11,14].map((x,j)=>[row+(j+1),x,3+i*5]))
        .map(([deskId, x, y]) => ({
          type: 'opendesk', x, y, deskId, seat: { x, y: y - 1 }, screen: 'n', occupant: null, deskLabel: '', monitors: () => 1,
          interact: { label: (prop) => prop.assignment || (prop.occupant ? `${prop.deskLabel||'Desk '+deskId} — ${prop.occupant}` : `Open desk ${deskId} — Sit down`), action: 'desk_sit' },
        })),
      // One chair per desk, on the seat tile behind it.
      ...[2,7].flatMap(y=>[2,5,8,11,14].map((x,i)=>({type:'officechair',x,y,
        forDesk:(y===2?'A':'B')+(i+1)}))),
      { type:'hourswall', x:0, y:2, current:()=>state.billableStudyMs,
        interact:{label:'Billable Hours — Firm High Scores',action:'high_scores',standAt:{x:1,y:6}} },
      { type: 'noticeboard', x: 4, y: 0 },
      { type: 'wallclock', x: 9, y: 0 },
      { type: 'coffeemachine', x: 1, y: 11 },
      { type: 'readingtable', x: 12, y: 11 },
      stereo(16, 2),
      { type: 'plant', x: 1, y: 1 },
      { type: 'plant', x: 16, y: 11 },
    ],
    portals: [
      { x: 17, y: 6, label: 'Firm lobby · Floor 1', station: 'Firm lobby', to: 'office', dest: { x: 12, y: 7 } },
      { x: 9, y: 12, label: 'Leave the Associates’ Floor — to the street', to: 'street', dest: { x: 4, y: 6 } },
    ],
    npcs: [],
  },

  // ------------------------------------------------------------------ STREET
  // The Judicial Dome: buildings along the back row, a wide pavement, a two-lane
  // road for the driverless traffic, and a park on the far side reached by
  // the crosswalks. The Supreme Court of Mars is set back from the building line
  // behind its own plaza: rows 0–4 hold the whole west front, its forty-four
  // steps, fountains, flags and statues, and open straight onto the pavement.
  street: {
    id: 'street',
    name: 'The Judicial Dome',
    w: AVENUE_WIDTH, h: 20,
    outdoor: true,
    spawn: { x: 4, y: 6 },
    crossings: [{ x0: 21, x1: 22, y0: 8, y1: 9 }, { x0: 50, x1: 51, y0: 8, y1: 9 }, {x0:84,x1:85,y0:8,y1:9}, {x0:109,x1:110,y0:8,y1:9}],
    traffic: { road: AVENUE_ROAD, count: 8, speed: 3.4 },
    tile(x, y) {
      if (y <= 4) {                                                   // the Court's plaza; Widget has a landscaped forecourt
        if (x >= 73 && x<=79 && y >= 2) return 'p'; // stone plinth beneath the terraces
        if (inRect(x,y,62,3,63,4))return '.'; // lawn between LQ HQ and the District Court
        if (inRect(x,y,119,2,121,4))return 'd'; // Redacre
        if (y===4 && x>=80 && x<=118) return 'p'; // foundations and planting beds along the east sidewalk
        if (x < 16 || x > 28) return 'x';
        const grass = (x * 7 + y * 13) % 4 === 0 ? ',' : '.';
        if (x > 26) return grass;                                     // the Court's east lawn keeps Shannon's clear of the fountain
        if ((x === 16 || x === 26) && y >= 2) return grass;
        if (x >= 20 && x <= 22 && y >= 2) return 'm';                 // the marble walk up to the steps
        return 'P';
      }
      if (x>=BEACH_START) return beachTile(x,y);
      if (AVENUE_ROAD.paved(x, y)) {
        return ([21,22,50,51,84,85,109,110].includes(x)) ? 'c' : 'a';
      }
      if (y <= 10 || x <= 1 || x >= 121) return 'p';
      if(x>=77 && (y===14||y===18||([84,85,109,110,120].includes(x)&&y<=18)))return 'd';
      if (inRect(x, y, 7, 12, 11, 13)) return 'o';                   // the pond
      if (inRect(x, y, 45, 15, 50, 18)) return 'o';                  // Holmes Lake
      if (x>=55 && x<=76 && y>=11) {
        // Branches of the gravel walk reunite beside the koi pond.
        const bend = x>=61 && x<=65 ? 15 : x>=68 && x<=73 ? 13 : 14;
        const crossPath = [56,61,67,73,76].includes(x) && y<=18;
        if (y===bend || crossPath || (x===65 && y===14) || y===18) return 'd';
      }
      if (y === 14 && x >= 2 && x < 55) return 'd';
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
      { type: 'bldg_tailor', x: 8, y: 4 },
      { type: 'bldg_tudor', x: 10, y: 4 },
      // The Supreme Court of Mars, set back behind its plaza.
      { type: 'bldg_court_plaza', x: 16, y: 0 },
      { type: 'statue', x: 18, y: 1, variant: 'contemplation', title: COURT_PLAQUES.contemplation.title, text: COURT_PLAQUES.contemplation.text,
        interact: { label: COURT_PLAQUES.contemplation.title, action: 'court_plaque' } },
      { type: 'statue', x: 24, y: 1, variant: 'authority', title: COURT_PLAQUES.authority.title, text: COURT_PLAQUES.authority.text,
        interact: { label: COURT_PLAQUES.authority.title, action: 'court_plaque' } },
      { type: 'flag', x: 17, y: 1, outdoor: true }, { type: 'flag', x: 25, y: 1, outdoor: true },
      { type: 'fountain', x: 17, y: 2 }, { type: 'fountain', x: 24, y: 2 },
      { type: 'lamppost', x: 19, y: 2 }, { type: 'lamppost', x: 23, y: 2 },
      { type: 'tree', x: 16, y: 3 }, { type: 'tree', x: 26, y: 3 }, { type: 'tree', x: 28, y: 1 },
      ...EAST_GARDEN,
      {type:'lot',x:119,y:2,built:()=>hasUpgrade('mansion'),owned:()=>state.redacreDay!=null,
        interact:{label:p=>p.built()?'Beach Front Villas · Enter':p.owned()?'Beach Front Villas · View deed':'Redacre · For sale · 10,000 gold',action:'redacre',standAt:{x:120,y:5}}},
      { type: 'bldg_tavern', x: 29, y: 4 },
      { type: 'tree', x: 35, y: 4 },
      { type: 'bldg_steakhouse', x: 36, y: 4 },
      { type: 'bldg_library', x: 40, y: 4 },
      { type: 'lamppost', x: 8, y: 7 },
      { type: 'lamppost', x: 15, y: 7 },
      { type: 'lamppost', x: 27, y: 7 },
      { type: 'lamppost', x: 35, y: 7 },
      { type: 'lamppost', x: 44, y: 7 },
      // The park.
      { type: 'fountain', x: 24, y: 11 },
      ...STREET_BEDS,
      {type:'fir',x:2,y:12},{type:'fir',x:5,y:12},
      {type:'palm',x:125,y:6},{type:'palm',x:123,y:18},
      {type:'parasol',x:124,y:12},
      { type: 'lamppost', x: 20, y: 11 },
      { type: 'lamppost', x: 30, y: 13 },
      { type: 'lamppost', x: 13, y: 13 },
      ...[[13, 11], [15, 12], [18, 11], [29, 11], [38, 11], [40, 12], [42, 11], [43, 13], [12, 12]].map(([x, y]) => ({ type: 'tree', x, y })),
      // The eastern shops and the District Court of Mars.
      { type: 'bldg_datacenter', x: 44, y: 4 },
      { type: 'bldg_barber', x: 50, y: 4 },
      { type: 'bldg_depot', x: 53, y: 4 },
      { type: 'bldg_lqhq', x: 56, y: 4 },
      { type: 'bldg_district_court', x: 64, y: 4 },
      { type: 'bldg_widget', x: 73, y: 2 },
      { type: 'lamppost', x: 65, y: 5 },
      { type: 'tree', x: 62, y: 3, species: 2 }, { type: 'tree', x: 62, y: 4 },
      { type: 'lamppost', x: 60, y: 7 }, { type: 'lamppost', x: 71, y: 5 },
      { type: 'lamppost', x: 52, y: 7 },
      // Botanical garden at the east end. The plants are scenery.
      ...[[57,11,0],[62,11,2],[68,14,1],[70,11,4],[74,15,6],[58,15,5],[64,16,3]].map(([x,y,variant])=>({type:'gardenisland',x,y,variant})),
      ...[[57,13],[59,12],[62,13],[62,19],[65,12],[68,11],[74,12],[74,17],[59,19],[65,19],[72,19]]
        .map(([x,y])=>({type:'perennials',x,y})),
      ...[[57,17],[60,13],[66,16],[72,12],[75,13]].map(([x,y])=>({type:'gardenlight',x,y})),

      {type:'bench',x:71,y:15,facing:'n',
        interact:{label:'Sit in the garden',action:'garden_seat',standAt:{x:71,y:14}}},
      // Holmes Lake.
      {type:'bench',x:47,y:13,interact:{label:'Sit at Holmes Lake',action:'garden_seat',standAt:{x:47,y:14}}},
      { type: 'lamppost', x: 44, y: 16 }, { type: 'lamppost', x: 51, y: 16 }, { type: 'lamppost', x: 53, y: 12 },
      // The south lawn.
      ...[[10,18],[30,18],[40,16]].map(([x,y])=>({type:'gardenisland',x,y,variant:6})),
      { type: 'lamppost', x: 8, y: 16 }, { type: 'lamppost', x: 20, y: 16 }, { type: 'lamppost', x: 34, y: 16 },
      ...[[3,15,1,50],[16,15,3,73],[18,15,5,59],[27,15,2,97],[36,15,4,60],[38,15,0,78]]
        .map(([x,y,variant,size])=>({type:'tropical',x,y,variant,size})),
      {type:'bench',x:8,y:15,facing:'n',interact:{label:'Sit beside the pond',action:'garden_seat',standAt:{x:8,y:14}}},
      {type:'float',x:10,y:13,interact:{label:'Fish at Tudor Pond',action:'fish',standAt:{x:10,y:14}}},
      ...[[3, 19], [6, 19], [14, 19], [17, 18], [25, 19], [29, 18], [36, 19], [39, 18], [43, 12], [43, 18], [44, 11], [47, 11], [54, 11], [55, 13], [55, 17], [54, 19]].map(([x, y]) => ({ type: 'tree', x, y })),
    ],
    portals: [
      { x: 4, y: 5, label: 'Hardsell & Firestone — Law Office Lobby', to: 'office', dest: { x: 6, y: 11 } },
      { x: 9, y: 5, label: 'Enter Tailor', to: 'tailor', dest: { x:4,y:7 } },
      { x: 12, y: 5, label: 'The Tudor — Apartments', to: 'lobby', dest: { x: 4, y: 5 } },
      { x: 21, y: 1, label: 'Supreme Court of Mars — up the steps', to: 'great_hall', dest: { x: 4, y: 17 } },
      { x: 31, y: 5, label: 'Shannon’s — Local Lounge', to: 'sidebar', dest: { x: 7, y: 11 } },
      { x: 38, y: 5, label: 'Enter Mothership Cafe', to: 'steakhouse', dest: { x: 6, y: 9 } },
      { x: 42, y: 5, label: 'Law Library', to: 'law_library', dest: { x: 13, y: 13 } },
      { x: 46, y: 5, label: 'Juris Data Center', to: 'datacenter', dest: { x: 9, y: 13 } },
      { x: 51, y: 5, label: 'Enter the barber shop', to: 'barbershop', dest: { x: 4, y: 7 } },
      { x: 54, y: 5, label: 'Enter Shipping Depot', to:'depot',dest:{x:4,y:5} },
      { x: 59, y: 5, label: 'LQ HQ — LegalQuants', to: 'lq_lobby', dest: { x: 13, y: 13 } },
      { x: 68, y: 5, label: 'Enter District Court of Mars', to: 'district_court', dest: { x: 12, y: 20 } },
      { x: 76, y: 5, label: 'Enter Widget, Inc. · Lobby', to: 'widget', dest: { x: 8, y: 11 } },
      ...EAST_DOORS,
    ],
    npcs: [],
  },

  // The paths to each station remain clear on all four sides of the table.
  law_library: {
    id: 'law_library', name: 'Law Library',
    w: 15, h: 15, walls: 'wood', spawn: { x: 13, y: 13 },
    light: { pool: '255,207,137', poolAlpha: 0.22, dark: 0.32 },
    tile: hallTile,
    props: [
      ...SHELVES.map(({row,action,label})=>({type:'archive',x:2,y:row,interact:{label,action,standAt:{x:3,y:row+1}}})),
      { type: 'study', x: 6, y: 4, interact: { label: 'One memo, two offices — try the case', action: 'compare', standAt: { x: 10, y: 9 } } },
      { type: 'catalogue', x: 12, y: 5, interact: { label: 'U.S. sources — 56 jurisdictions', action: 'us_atlas', standAt: { x: 11, y: 6 } } },
      { type: 'pearl', x: 11, y: 0, interact: { label: 'Pearl reading room — world collections', action: 'world_atlas', standAt: { x: 11, y: 3 } } },
    ],
    portals: [{ x: 14, y: 14, label: 'Leave the Law Library', to: 'street', dest: { x: 42, y: 6 } }],
    npcs: [],
  },

  lq_lobby: LQ_LOBBY,
  lq_lab: LQ_LAB,
  lq_conference: LQ_CONFERENCE,
  lq_regulatory: LQ_REGULATORY,
  lq_hq: {
    id: 'lq_hq', name: 'LQ HQ — Observatory',
    w: 14, h: 11, walls: 'graphite', spawn: { x: 6, y: 9 },
    light: { pool: '49,245,165', poolAlpha: 0.16, dark: 0.38 },
    tile() { return 'f'; },
    props: [
      { type: 'hologram', x:5,y:2 },
      { type: 'lq_console', x: 5, y: 6, interact: { label: 'Ask LQ-AI', action: 'ask_lq', standAt: { x: 6, y: 7 } } },
      {type:'discovery',x:10,y:5,interact:{label:'Discovery Terminal — find the LegalQuants',action:'lq_terminal',standAt:{x:11,y:6}}},
      { type:'plant',x:1,y:1 }, { type:'plant',x:12,y:1 }, { type:'plant',x:12,y:9 },
    ],
    portals: [{...LQ_LANDING}],
    npcs: [],
  },

  // The preview is local to the sign. This floor has no career or account state.
  widget: {
    id:'widget', name:'Widget, Inc.', w:17, h:13, walls:'graphite',
    spawn:{x:8,y:11},
    light:{pool:'173,224,239',poolAlpha:.14,dark:.38},
    tile(){return 'm';},
    props:[widgetLift(1),{type:'worktop',x:12,y:3},{type:'widgetboard',x:6,y:9,interact:{label:'Widget, Inc. · Preview the in-house role',action:'widget_preview',standAt:{x:7,y:10}}}], npcs:[],
    portals:[{x:8,y:12,label:'Leave Widget, Inc. — The Judicial Dome',to:'street',dest:{x:76,y:6}}],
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
      dcPlaque(6, 11, 'inference'), dcPlaque(12, 11, 'justices'),
      dcPlaque(7, 12, 'welcome'), dcPlaque(16, 12, 'fire'), dcPlaque(3, 13, 'redundancy'),
      { type: 'suppression', x: 17, y: 12 },
      { type: 'consoledesk', x: 12, y: 13, title: DC_LABELS.console.title, text: DC_LABELS.console.text, footer: DC_FOOTER, panel: true, console: true,
        interact: { label: 'Operations Console — the code that runs LawScape', action: 'ops_console' } },
    ],
    portals: [{ x: 9, y: 14, label: 'Leave the Data Center — to The Judicial Dome', to: 'street', dest: { x: 46, y: 6 } }],
    npcs: [
      ROVER_CREW.supervisor,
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
    npcs: [],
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
      { type:'neon', x:0, y:4, visible:()=>homeHas('neon') },
      stereo(8, 6, true),
      { type:'degree', x:4, y:1, name:homeDiploma, visible:()=>homeHas('degree'),
        interact:{label:'Golden Law Degree',action:'degree',standAt:{x:4,y:2}} },
      { type:'aquarium', x:1, y:5, fish:homeFish, visible:()=>homeHas('aquarium'),
        interact:{label:'Martian Aquarium',action:'aquarium',standAt:{x:2,y:5}} },
      // Both mattresses run three tiles from headboard to footboard.
      { type: 'bed', x: 1, y: 1, visible: () => !homeHas('mattress'),
        interact: { label: 'Bed — Rest', action: 'rest',standAt:{x:2,y:4} } },
      { type: 'bigbed', x: 1, y: 1, visible: () => homeHas('mattress'),
        interact: { label: 'Queen Bed — Rest', action: 'rest',standAt:{x:2,y:4} } },
      { type: 'kitchenette', x: 5, y: 1, visible: () => !homeHas('kitchen'),
        interact: { label: 'Ramen Noodles — 5 gold / +5 Ethics', action: 'eat_ramen' } },
      { type: 'stove', x: 5, y: 1, visible: () => homeHas('kitchen'),
        interact: { label: 'Kitchen — Cook Meal (5 gold / +30 Ethics)', action: 'cook_meal' } },
      { type: 'fridge', x: 7, y: 1, visible: () => homeHas('kitchen') },
      { type: 'coffeemachine', x: 8, y: 1, owned: () => homeHas('coffee'),
        interact: { label: 'Coffee Machine', action: 'flavor_coffee', standAt: { x: 8, y: 2 } } },
      { type: 'wardrobe', x: 9, y: 1, expanded: () => homeHas('wardrobe_rack'),
        interact: { label: 'Wardrobe', action: 'wardrobe', standAt: { x: 9, y: 2 } } },
      { type: 'wallclock', x: 6, y: 0, visible:()=>homeHas('homedesk') },
      { type: 'wallwindow', x: 3, y: 0, visible: () => homeHas('cityview') },
      { type: 'sofa', x: 8, y: 3, facing: 'e', leather:()=>homeHas('leather_couch'), visible: () => homeHas('cityview')||homeHas('leather_couch'),
        interact: { label: 'Sit on the couch', action: 'watch_tv', standAt:{x:7,y:4} } },
      { type: 'plant', x: 1, y: 7 },
    ],
    portals: [
      { x: 4, y: 8, label: 'Leave the Apartment — to the hallway', to: 'hallway' },
    ],
    npcs: [
      { id:'butler', get name() { return homeButlerName(); }, x:6, y:3, talk:'butler', icon:'dot',
        look:{robotButler:true,coffee:true},visible:()=>homeHas('butler') },
      // The adopted pet wanders the apartment once `adopt_pet` has run.
      { id: 'pet', get name() { return homePet()?.name || 'Pet'; }, x: 6, y: 6,
        look: () => ({ pet: homePet() }), talk: 'pet', wander: true, speed: 2,
        visible: () => !!homePet() },
    ],
  },
};

// A second interior on the same private home channel. The tenant picks the
// destination at the Redacre gate. Admitted visitors see the host's layout.
// Keep shared, permanently blocked Tudor tiles occupied in both layouts.
export const MANSION = {
  id:'apartment', mansion:true, name:'Beach Front Villas · Suite', walls:'marble',wallHeight:242,
  w:10, h:9, spawn:{x:4,y:7},
  tile(x,y){return !x||!y?'x':inRect(x,y,2,4,4,6)?'r':y>=6?'w':'m';},
  props:[
    {type:'bigbed',x:1,y:1,interact:{label:'Rest in the suite',action:'rest',standAt:{x:2,y:4}}},
    {type:'villaReader',x:3,y:1,interact:{label:'Private library',action:'private_library',standAt:{x:4,y:2}}},
    {type:'villaBar',x:5,y:1},
    {type:'plant',x:7,y:1},{type:'plant',x:8,y:1},
    {type:'wardrobe',x:9,y:1,expanded:()=>true,interact:{label:'Wardrobe',action:'wardrobe',standAt:{x:9,y:2}}},
    {type:'sofa',x:1,y:5,facing:'e',leather:()=>true,interact:{label:'Sit on the terrace',action:'watch_tv',standAt:{x:2,y:5}}},
    {type:'palm',x:1,y:7,potted:true},{type:'palm',x:9,y:4,potted:true},
    {type:'lamptable',x:3,y:5},
    stereo(8, 2, true),
  ],
  npcs:[{id:'butler', get name() { return homeButlerName(); },x:5,y:6,talk:'butler',icon:'dot',
    look:{robotButler:true,coffee:true},visible:()=>homeHas('butler')}],
  portals:[
    {x:4,y:8,label:'Leave Beach Front Villas',to:'street',dest:{x:120,y:5}},
    {x:8,y:8,station:'Pool room',label:'Walk to the pool room',to:'apartment',villaRoom:'pool'},
  ],
};

// The pool and suite share the private unit and invitation, but have
// independent furnishings, player positions and room chat.
export const VILLA_POOL = {
  id:'apartment',mansion:true,poolRoom:true,name:'Beach Front Villas · Pool room',
  walls:'marble',wallHeight:242,w:10,h:9,spawn:{x:4,y:7},
  tile(x,y){return !x||!y?'x':y>=6||x<4?'w':'m';},
  props:[
    {type:'villaCabana',x:1,y:1},
    {type:'palm',x:1,y:4,potted:true},{type:'palm',x:1,y:7,potted:true},
    {type:'poolbed',x:2,y:5},{type:'pooltable',x:2,y:6},{type:'poolbed',x:2,y:7},
    {type:'poolbed',x:6,y:7},{type:'poolbed',x:8,y:7},{type:'pooltable',x:9,y:6},
    {type:'plant',x:7,y:1},{type:'palm',x:8,y:1,potted:true},{type:'plant',x:9,y:1},
  ],
  npcs:[],
  portals:[{x:4,y:8,station:'Back to suite',label:'Return to the suite',to:'apartment',villaRoom:'suite',dest:{x:8,y:7}}],
};

for(const zone of [...Object.values(ZONES),MANSION,VILLA_POOL]){
  for(const prop of zone.props){
    const shape=plantShape(prop,zone.id);
    if(shape)prop.growth=shape;
  }
}

// Which way a seat on this tile faces: 'n' means the sitter looks toward the
// back wall (the bench, the judge), so the figure is drawn from behind.
// Visitor chairs and gallery seats turn the sitter. Deposition chairs keep the side view.
const SEAT_TYPES = new Set(['bench', 'benchv', 'pressbench', 'chairrow','visitorchair','clientchair','grillseat']);
export function seatFacingAt(zone, x, y) {
  for (const prop of zone?.props || []) {
    if (!SEAT_TYPES.has(prop.type) || !prop.facing) continue;
    if(prop.type==='clientchair' && prop.interact?.action!=='sit')continue;
    if (prop.visible && !prop.visible()) continue;
    const w = prop.type === 'bench' ? 2 : 1;
    const h = prop.type === 'benchv' || prop.type === 'pressbench' ? 2 : 1;
    if (x >= prop.x && x < prop.x + w && y >= prop.y && y < prop.y + h) return prop.facing;
  }
  return null;
}

// Movement through a door or lift can discover one room at a time.
export function connectedRooms(from,to) {
  return from===to || ZONES[from]?.portals.some(p=>p.to===to)
    || ['hallway','lobby'].includes(from)&&['lobby','hallway','apartment'].includes(to)
    || !!firmFloor(from)&&!!firmFloor(to)
    || LQ_FLOORS.includes(from)&&LQ_FLOORS.includes(to)
    || /^widget($|_)/.test(from)&&/^widget($|_)/.test(to);
}
