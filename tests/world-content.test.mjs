import test from 'node:test';
import assert from 'node:assert/strict';

import { walkable } from '../server/movement.mjs';
import { CAMPUS, travelImage } from '../js/data/campus.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
import { existsSync } from 'node:fs';
import { MANSION, VILLA_POOL, ZONES, tileBlocked, seatFacingAt } from '../js/world/zones.js';
import { poolDepth } from '../js/world/luxury.js';
import { facesAway } from '../js/entities/actor.js';
import { homeHas, homePet, setHomeView, visitingHome } from '../js/state.js';
import { INTERIORS } from '../js/engine/interiors.js';
import { dartDrift, scoreDart } from '../js/ui/darts.js';
import { hallTarget } from '../js/world/reading-hall.js';
import { PROPS } from '../js/world/props.js';
import { findPath } from '../js/engine/pathfind.js';
import { CHIEF_JUSTICES, COURT_SECTIONS } from '../js/data/court.js';
import { MARS_JUSTICES } from '../js/data/mars-court.js';
import { DC_FOOTER } from '../js/data/datacenter.js';

test('the local world includes all public and interior destinations', () => {
  assert.deepEqual(
    Object.keys(ZONES).sort(),
    ['office', 'corner_office', 'linda_office', 'conference_room', 'great_hall', 'courtroom', 'sidebar', 'associates', 'street', 'datacenter', 'lobby', 'hallway', 'apartment', 'barbershop', 'steakhouse', 'district_court', 'lq_lobby', 'lq_hq', 'lq_lab', 'lq_conference', 'lq_regulatory', 'law_library','widget','depot','tailor','law_school','jail','defenders_lobby','defender','attorneys_lobby','prosecutor','newsroom','registry','widget_sales','widget_exec','widget_legal','widget_board','judges_chambers','supreme_chambers'].sort(),
  );
});

// Walkability that honours upgrade-gated props (none owned in tests).
const walkIn = (zone) => (x, y) => x >= 0 && y >= 0 && x < zone.w && y < zone.h && !tileBlocked(zone.tile(x, y))
  && !(zone.walls && (x === 0 || y === 0))
  && !zone.props.some((prop) => { if (prop.visible && !prop.visible()) return false; const def = PROPS[prop.type]; return def.solid && x >= prop.x && x < prop.x + def.w && y >= prop.y && y < prop.y + def.h; });

test('street signs match Travel, the depot is clear and the remaining benches serve the pond, lake and garden', () => {
  const { portals, props } = ZONES.street;
  for (const [id, name] of [['tailor', 'Tailor'], ['district_court', 'District Court of Mars']]) {
    assert.equal(CAMPUS[id][1], name);
    assert.equal(ZONES[id].name, name);
    assert.equal(portals.find(p => p.to === id).label, 'Enter ' + name);
    assert.ok(ZONES[id].portals[0].label.startsWith('Leave ' + name));
  }
  const depot = portals.find(p => p.to === 'depot');
  const counter=ZONES.depot.props.find(p=>p.type==='dispatchcounter');
  assert.equal(counter.plate,'Shipping Department');
  const origin={worldToScreen:()=>({x:0,y:0}),viewScale:1};
  for(const u of [4,46,88])assert.ok(PROPS.dispatchcounter.hitTest(origin,counter,u,u/2-20));
  assert.ok(!props.some(p => p.type === 'tree' && Math.abs(p.x-depot.x)<=1 && p.y>=5 && p.y<=7));
  assert.deepEqual(props.filter(p => p.type === 'bench').map(p => p.y).sort((a,b) => a-b), [13,15,15]);
  assert.ok(!ZONES.lq_hq.props.some(p => p.type === 'coffeemachine'));
  assert.ok(ZONES.apartment.props.some(p => p.interact?.action === 'flavor_coffee'));
});

test('every building door opens onto the street and each street door leads back inside', () => {
  const street = ZONES.street;
  assert.equal(street.outdoor, true); assert.equal(street.walls, undefined);
  assert.ok(street.w >= 50 && street.h >= 18 && street.h <= 22, 'the street reads side-on: wide, with a deep park');
  for (const landmark of ['bldg_tower', 'bldg_tudor', 'bldg_court_plaza', 'bldg_tavern', 'bldg_datacenter', 'bldg_steakhouse', 'bldg_barber', 'bldg_lqhq', 'bldg_district_court', 'bldg_library','bldg_widget','bldg_depot','bldg_tailor']) assert.equal(street.props.filter((prop) => prop.type === landmark).length, 1, landmark);
  assert.ok(street.props.filter((prop) => PROPS[prop.type].backdrop).length >= 10, 'a mix of old and new buildings lines the avenue');
  for (const id of ['office', 'associates', 'lobby', 'great_hall', 'sidebar', 'datacenter', 'barbershop', 'steakhouse', 'lq_lobby', 'district_court', 'law_library','widget','depot','tailor']) {
    const door = ZONES[id].portals.find((portal) => portal.to === 'street');
    assert.ok(door && !door.travel, `${id} should lead to the street`);
    assert.ok(walkIn(street)(door.dest.x, door.dest.y), `${id} street arrival tile`);
    assert.notEqual(findPath(walkIn(street), street.w, street.h, street.spawn.x, street.spawn.y, door.dest.x, door.dest.y), null);
  }
  for (const door of street.portals) {
    const target = ZONES[door.to];
    assert.ok(target, door.label);
    assert.ok(walkIn(target)(door.dest.x, door.dest.y), `${door.to} arrival tile`);
    assert.notEqual(findPath(walkIn(street), street.w, street.h, street.spawn.x, street.spawn.y, door.x, door.y), null, door.label);
  }
  assert.deepEqual(street.portals.map((portal) => portal.to), ['office', 'tailor', 'lobby', 'great_hall', 'sidebar', 'steakhouse', 'law_library', 'datacenter', 'barbershop', 'depot', 'lq_lobby', 'district_court', 'widget','law_school','jail','defenders_lobby','attorneys_lobby','newsroom','registry']);
  assert.ok(Object.values(ZONES).every((zone) => zone.portals.every((portal) => !portal.travel)), 'no teleport-only exits remain');
});

test('furniture faces the right way and sits against the walls', () => {
  const office = ZONES.office;
  const lizChair = office.props.find((prop) => prop.type === 'officechair' && typeof prop.broken === 'function');
  assert.deepEqual({ x: lizChair.x, y: lizChair.y }, { x: 1, y: 9 });
  assert.equal(typeof lizChair.broken, 'function'); assert.equal(lizChair.broken(), true, 'broken until the upgrade');
  const liz = office.npcs.find((npc) => npc.id === 'secretary');
  assert.equal(liz.seated, true); assert.deepEqual({ x: liz.x, y: liz.y }, { x: 1, y: 9 });
  assert.equal(office.props.some((prop) => prop.type === 'clientchair'), false, 'no stray chair in the middle of the office');
  const espresso = office.props.find((prop) => prop.interact?.action === 'espresso');
  assert.equal(espresso.type, 'coffeemachine'); assert.equal(typeof espresso.visible, 'function');

  const jim = ZONES.corner_office;
  assert.equal(jim.props.some((prop) => prop.type === 'plant'), false, 'no plant in Jim’s office');
  assert.ok(jim.props.filter((prop) => prop.type === 'clientchair').every((prop) => prop.facing === 'n'), 'client chairs face Jim’s desk');
  assert.equal(jim.props.find((prop) => prop.type === 'barcart').y, 1, 'bar cart against the back wall');
  assert.equal(jim.props.find((prop) => prop.type === 'executivedesk').screen, 'n');
  assert.equal(jim.npcs[0].seated, true);

  const linda = ZONES.linda_office;
  assert.ok(!linda.props.some(prop=>prop.type==='bookshelf'), 'the elevator replaces the freestanding bookcase');
  assert.equal(linda.props.find((prop) => prop.type === 'executivedesk').screen, 'n');
  assert.ok(linda.props.some((prop) => prop.type === 'officechair')); assert.equal(linda.npcs[0].seated, true);

  const plants = ZONES.conference_room.props.filter((prop) => prop.type === 'plant');
  assert.ok(plants.length >= 2 && plants.every((prop) => prop.x === 1 || prop.x === ZONES.conference_room.w - 1), 'conference plants along the sides');
  assert.ok(ZONES.courtroom.props.filter((prop) => prop.type === 'bench').every((prop) => prop.facing === 'n'), 'benches face the judge');

  const apartment = ZONES.apartment;
  assert.equal(apartment.props.find((prop) => prop.type === 'plant').x, 1);
  const beds = apartment.props.filter((prop) => ['bed', 'bigbed'].includes(prop.type));
  assert.deepEqual(beds.map((prop) => prop.type), ['bed', 'bigbed']);
  assert.ok(beds.every((prop) => prop.x === 1 && prop.y === 1 && prop.interact?.action === 'rest' && typeof prop.visible === 'function'));
  assert.equal(beds[0].visible(), true); assert.equal(beds[1].visible(), false, 'the queen bed needs the mattress upgrade');
  for (const {type} of beds) assert.deepEqual([PROPS[type].w, PROPS[type].h], [2, 3]);
  assert.equal(apartment.props.find((prop) => prop.type === 'coffeemachine').y, 1);
  const pet = apartment.npcs.find((npc) => npc.id === 'pet');
  assert.equal(pet.wander, true); assert.equal(pet.talk, 'pet'); assert.equal(typeof pet.visible, 'function'); assert.equal(pet.visible(), false);
  assert.equal(typeof pet.look, 'function');
});

test('every zone prop has a drawable definition', () => {
  for (const zone of Object.values(ZONES)) {
    for (const prop of zone.props) {
      assert.ok(PROPS[prop.type], `${zone.id} uses undefined prop ${prop.type}`);
    }
  }
});

test('the firm lobby keeps its street exit, side entrance and filing cabinet', () => {
  const office = ZONES.office;
  assert.deepEqual(
    office.portals.filter((portal) => portal.to).map((portal) => portal.to),
    ['associates', 'street'],
  );
  const filingStation = office.props.find(
    (prop) => prop.type === 'filingstation' && prop.interact?.action === 'doc_review',
  );
  assert.ok(filingStation);
  assert.ok(filingStation.x <= 2, 'document review should be in the left-hand corner');
  const upgradeCabinet = office.props.find((prop) => prop.interact?.action === 'shop_office');
  assert.equal(upgradeCabinet.x, filingStation.x + 2);
  for(const z of [office,ZONES.associates])assert.ok(!z.props.some(p=>p.type==='bookshelf'));
  assert.ok(ZONES.law_library.props.some(p=>p.type==='archive'&&p.interact.action==='reports'));
  assert.equal(office.npcs.find((npc) => npc.id === 'secretary').name, 'Liz Loza, Secretary');
  assert.equal(office.npcs.find((npc) => npc.id === 'paralegal').name, 'Riley Readsalot, Paralegal');
  for (const required of ['officechair', 'plant', 'fridge']) {
    assert.ok(office.props.some((prop) => prop.type === required), `missing office upgrade prop ${required}`);
  }
  assert.equal(office.props.some((prop) => prop.type === 'dotpainting'), false, 'the dot painting is gone');
  const fridge = office.props.find((prop) => prop.type === 'fridge');
  assert.equal(fridge.interact?.action, 'snack'); assert.equal(typeof fridge.visible, 'function'); assert.equal(fridge.stocked(), true);
  const riley = office.npcs.find((npc) => npc.id === 'paralegal');
  assert.equal(riley.seated, true);
  assert.ok(office.props.some((prop) => prop.type === 'officechair' && prop.x === riley.x && prop.y === riley.y && typeof prop.visible === 'function'), 'Riley has a chair on the same tile');
  assert.equal(typeof office.props.find((prop) => prop.type === 'desk').phone, 'function');
  assert.equal(office.props.some((prop) => prop.type === 'sofa'), false);
});

test('the witness and opposing counsel sit across the conference table and resolve to people even before a deposition starts', () => {
  const room = ZONES.conference_room, walk = walkIn(room);
  const npcs = room.npcs.filter((npc) => npc.talk === 'depo');
  assert.deepEqual(npcs.map((npc) => [npc.id, npc.x, npc.y, npc.seated, npc.facing]), [['depo_witness', 4, 3, true, 1], ['depo_counsel', 6, 3, true, -1]]);
  const table = room.props.find((prop) => prop.type === 'conftable');
  assert.equal(table.interact.label.includes('preview'), false);
  for (const npc of npcs) {
    assert.ok(room.props.some((prop) => prop.type === 'clientchair' && prop.x === npc.x && prop.y === npc.y), `${npc.id} has a chair`);
    assert.equal(npc.y, table.y - 1, 'seated on the far side of the table');
    assert.equal(typeof npc.name, 'function'); assert.equal(typeof npc.look, 'function');
    const look = npc.look(); const name = npc.name();
    assert.ok(name.length > 5 && look.suit && Number.isInteger(look.skin), name);
  }
  const reporter = room.npcs.find((npc) => npc.id === 'depo_reporter');
  assert.deepEqual([reporter.x, reporter.y, reporter.seated, reporter.talk, reporter.look.robotReporter], [3, 4, true, 'depo_reporter', true]);
  assert.ok(room.props.some((prop) => prop.type === 'clientchair' && prop.x === 3 && prop.y === 4), 'the reporter has the west-end chair');
  assert.ok(room.props.some((prop) => prop.type === 'scoreboard' && prop.board === 'depo' && prop.interact.action === 'high_scores'), 'a deposition board hangs on the wall');
  assert.ok(walk(5, 2) && walk(3, 2) && walk(7, 2), 'the row behind the chairs stays walkable');
  assert.notEqual(findPath(walk, room.w, room.h, room.spawn.x, room.spawn.y, 5, 2), null);
});

test('partner offices and conference room contain their defining fixtures', () => {
  assert.equal(ZONES.corner_office.npcs[0].name, 'Jim Hardsell, Managing Partner');
  assert.equal(ZONES.corner_office.npcs[0].talk, 'jim');
  assert.ok(ZONES.corner_office.props.some((prop) => prop.type === 'executivedesk'));
  assert.ok(ZONES.corner_office.props.some(
    (prop) => prop.type === 'barcart' && prop.interact?.action === 'whiskey',
  ));
  const safe = ZONES.corner_office.props.find(
    (prop) => prop.type === 'safe' && prop.interact?.action === 'moneybags_safe',
  );
  assert.ok(safe);
  assert.ok(safe.x <= 2 && safe.y >= 4, 'the safe should sit left and below the windows');
  const jimWindows = ZONES.corner_office.props.filter((prop) => prop.type === 'wallwindow');
  assert.ok(jimWindows.length >= 3);
  assert.ok(jimWindows.every((prop) => prop.y === 0));

  assert.equal(ZONES.linda_office.npcs[0].name, 'Linda Firestone, Partner');
  assert.equal(ZONES.linda_office.npcs[0].talk, 'linda');
  assert.equal(ZONES.linda_office.npcs[0].look.hair, 2);
  assert.ok(ZONES.linda_office.props.some((prop) => prop.type === 'executivedesk'));
  const lindaWindows = ZONES.linda_office.props.filter((prop) => prop.type === 'wallwindow');
  assert.ok(lindaWindows.length >= 3);
  assert.ok(lindaWindows.every((prop) => prop.y === 0));

  assert.ok(ZONES.conference_room.props.some((prop) => prop.type === 'exhibits' && prop.interact.action==='exhibit_tv'));
  const conftable = ZONES.conference_room.props.find((prop) => prop.type === 'conftable');
  assert.equal(conftable.interact?.action, 'deposition', 'the conference table opens the deposition practice preview');
});

test('the City View Apartment upgrade adds its wall window and sofa without a television', () => {
  const cityViewProps = ZONES.apartment.props.filter(
    (prop) => ['wallwindow', 'sofa'].includes(prop.type),
  );
  assert.deepEqual(cityViewProps.map((prop) => prop.type), ['wallwindow', 'sofa']);
  assert.equal(cityViewProps.find((prop) => prop.type === 'wallwindow').y, 0);
  assert.ok(cityViewProps.every((prop) => typeof prop.visible === 'function'));
  const sofa = cityViewProps.find((prop) => prop.type === 'sofa');
  assert.equal(sofa.interact?.action, 'watch_tv');
  assert.match(sofa.interact?.label, /couch/i);
  assert.equal(ZONES.apartment.props.some((prop) => prop.type === 'tv'), false);
});

test('apartment food, wardrobe, and clock fixtures match their upgraded layout', () => {
  const apartment = ZONES.apartment;
  assert.ok(apartment.props.some(
    (prop) => prop.type === 'kitchenette' && prop.interact?.action === 'eat_ramen',
  ));
  assert.ok(apartment.props.some(
    (prop) => prop.type === 'stove' && prop.interact?.action === 'cook_meal',
  ));
  assert.ok(apartment.props.some((prop) => prop.type === 'fridge'));
  const wardrobe=apartment.props.find(p=>p.type==='wardrobe'), machine=apartment.props.find(p=>p.type==='coffeemachine');
  assert.deepEqual([wardrobe.x,wardrobe.y],[machine.x+1,machine.y]);
  const view={worldToScreen:(x,y)=>({x:(x-y)*32,y:(x+y)*16}),viewScale:1};
  for(const [prop,other] of [[machine,wardrobe],[wardrobe,machine]]){
    const {x,y}=view.worldToScreen(prop.x,prop.y);
    assert.ok(walkable('apartment',prop.interact.standAt.x,prop.interact.standAt.y));
    assert.ok(PROPS[prop.type].hitTest(view,prop,x,y-43));
    assert.ok(!PROPS[other.type].hitTest(view,other,x,y-43));
  }
  const clock = apartment.props.find((prop) => prop.type === 'wallclock');
  assert.ok(clock);
  assert.equal(clock.y, 0);
  assert.ok(clock.x <= 6, 'the clock should sit far enough inward to render fully');
});

test('Derek Balam is the courtroom bailiff with an interactive role and badge', () => {
  const courtroom = ZONES.courtroom;
  assert.equal(courtroom.npcs.length, 2);
  assert.ok(courtroom.npcs.some(n=>n.talk==='press'&&n.look.media));
  const derek=courtroom.npcs.find(n=>n.id==='derek_balam');
  assert.equal(derek.name, 'Derek Balam, Bailiff');
  assert.equal(derek.talk, 'bailiff');
  assert.equal(derek.look.badge, true);
  assert.ok(!courtroom.props.some(p=>p.type==='flag'));
  assert.deepEqual({ x: derek.x, y: derek.y }, { x: 18, y: 4 }, 'Derek stands by the Marshal’s desk');
  for (const required of ['scotusbench', 'counseltable', 'lectern', 'bench', 'pressbench', 'chairrow', 'brassrail', 'marblecolumn', 'drape', 'plaque', 'clerkcounter']) {
    assert.ok(courtroom.props.some((prop) => prop.type === required), `missing ${required}`);
  }
});

test('each Mars robot has a reachable seat and selectable face and nameplate', () => {
  const room = ZONES.courtroom;
  const bench = room.props.find(p => p.type === 'scotusbench');
  const { seatAt, h } = PROPS.scotusbench;
  assert.equal(bench.seats, MARS_JUSTICES);
  assert.deepEqual(bench.interact.standAt, { x: bench.x + 4, y: bench.y + h });
  for (const [i, justice] of bench.seats.entries()) {
    assert.ok(findPath(walkIn(room), room.w, room.h, room.spawn.x, room.spawn.y, bench.x + i, bench.y + h));
    for (const viewScale of [.6, 1, 2]) {
      const view = { viewScale, worldToScreen: () => ({ x: 125, y: 320 }) };
      const pick = (x, y) => seatAt(view, bench, 125 + viewScale*x, 320 + viewScale*y);
      assert.equal(pick(32*i + 5, 16*i - 96), i, justice.name + ' face');
      assert.equal(pick(32*i - 18, 16*i - 20), i, justice.name + ' nameplate');
      assert.equal(pick(32*i, 16*i + 32), -1, 'the floor is outside the bench');
    }
  }
});

test('the courtroom follows the Supreme Court of Mars seating chart: bench, columns, drapes, rail and lettered plaques', () => {
  const courtroom = ZONES.courtroom;
  assert.equal(courtroom.name, 'Supreme Court of Mars — Courtroom');
  assert.ok(courtroom.w >= 24 && courtroom.h >= 21, 'a much larger room');
  const benches = courtroom.props.filter((prop) => prop.type === 'scotusbench');
  assert.equal(benches.length, 1); assert.equal(benches[0].interact.action, 'judge'); assert.deepEqual([PROPS.scotusbench.w, PROPS.scotusbench.h], [9, 2]);
  assert.equal(benches[0].x + 4, 12, 'the Chief Justice’s chair sits on the centre aisle');
  const columns = courtroom.props.filter((prop) => prop.type === 'marblecolumn');
  assert.equal(columns.length, 8); assert.ok(columns.every((prop) => prop.x === 1 || prop.x === courtroom.w - 1));
  assert.ok(courtroom.props.filter((prop) => prop.type === 'drape').every((prop) => prop.y === 0));
  const rails = courtroom.props.filter((prop) => prop.type === 'brassrail');
  assert.equal(rails.length, 22); assert.ok(rails.every((prop) => prop.y === 15 && prop.x !== 12), 'the bar leaves the centre aisle open');
  assert.equal(courtroom.props.filter((prop) => prop.type === 'pressbench' && prop.facing === 'e').length, 6, 'press section on the left');
  assert.equal(courtroom.props.filter((prop) => prop.type === 'pressbench' && prop.facing === 'w').length, 6, 'justices’ guests on the right');
  assert.equal(courtroom.props.filter((prop) => prop.type === 'chairrow').length, 6, 'the bar section');
  assert.equal(courtroom.props.filter((prop) => prop.type === 'bench').length, 16, 'the public gallery');
  const plaques = courtroom.props.filter((prop) => prop.interact?.action === 'court_plaque');
  const letters = new Set(plaques.map((prop) => prop.section).filter(Boolean));
  for (const letter of ['B', 'C', 'D', 'E', 'F', 'G', 'H']) assert.ok(letters.has(letter), `section ${letter} has a plaque`);
  for (const prop of plaques) { assert.ok(prop.title); assert.ok(Array.isArray(prop.text) && prop.text.join('').length > 40, `${prop.type} at ${prop.x},${prop.y} explains itself`); }
  assert.ok(!courtroom.props.some(p=>p.type==='witnessstand'));
  assert.ok(Object.values(COURT_SECTIONS).every((section) => section.title && section.text.length));
});

test('the Great Hall runs from The Judicial Dome to the bronze doors, lined with the former Chief Justices', () => {
  const hall = ZONES.great_hall;
  assert.equal(hall.name, 'Supreme Court of Mars — Great Hall');
  const busts = hall.props.filter((prop) => prop.type === 'bust');
  assert.equal(busts.length, CHIEF_JUSTICES.length);
  assert.deepEqual(busts.map((prop) => prop.short), CHIEF_JUSTICES.map((chief) => chief.short));
  assert.ok(busts.every((prop) => (prop.x === 1 || prop.x === hall.w - 1) && prop.interact?.action === 'court_plaque' && prop.text[0]));
  assert.equal(hall.props.filter((prop) => prop.type === 'marblecolumn').length, 10);
  const doors = hall.props.find((prop) => prop.type === 'bronzedoors');
  assert.equal(doors.y, 0); assert.ok(!doors.interact && !doors.panel);
  assert.deepEqual(hall.portals.map((portal) => portal.to), ['courtroom', 'street']);
  for (const [from, to] of [[hall, ZONES.courtroom], [hall, ZONES.street], [ZONES.courtroom, hall], [ZONES.street, hall]]) {
    const portal = from.portals.find((p) => p.to === to.id);
    assert.ok(walkIn(to)(portal.dest.x, portal.dest.y), `${from.id} → ${to.id} arrival tile`);
    assert.notEqual(findPath(walkIn(to), to.w, to.h, portal.dest.x, portal.dest.y, to.spawn.x, to.spawn.y), null, `${to.id} arrival reaches spawn`);
  }
  const street = ZONES.street;
  assert.deepEqual(street.props.filter((prop) => prop.type === 'bldg_court_plaza').map((prop) => [prop.x, prop.y]), [[16, 0]]);
  assert.equal(street.props.filter((prop) => prop.type === 'statue' && prop.y === 1 && prop.interact?.action === 'court_plaque').length, 2);
  assert.equal(street.props.filter((prop) => prop.type === 'flag' && prop.outdoor).length, 2);
});

test('the Supreme Court of Mars plaza is part of The Judicial Dome: set back behind the building line, open to the pavement', () => {
  const street = ZONES.street, walk = walkIn(street);
  assert.equal(PROPS.bldg_court_plaza.w, 11); assert.equal(PROPS.bldg_court_plaza.backdrop, true);
  assert.ok(!('court_plaza' in ZONES), 'no separate plaza zone');
  // The other buildings stand on row 4; nothing lies behind them.
  for (const type of ['bldg_tower', 'bldg_tudor', 'bldg_tavern', 'bldg_datacenter']) assert.equal(street.props.find((prop) => prop.type === type).y, 4, type);
  assert.equal(street.tile(5, 2), 'x'); assert.equal(street.tile(40, 0), 'x'); assert.ok(!walk(5, 2) && !walk(30, 3));
  // The plaza: marble walk up the middle, paving around it, lawn strips at the sides.
  assert.equal(street.tile(21, 3), 'm'); assert.equal(street.tile(18, 4), 'P'); assert.equal(street.tile(21, 1), 'P'); assert.ok(['.', ','].includes(street.tile(16, 3)));
  // The east lawn is three tiles wide so the fountain's basin no longer paints over Shannon's corner.
  for (const [x, y] of [[26, 3], [27, 1], [28, 4]]) assert.ok(['.', ','].includes(street.tile(x, y)), `lawn ${x},${y}`);
  assert.equal(street.tile(29, 3), 'x');
  assert.equal(street.props.find((prop) => prop.type === 'bldg_tavern').x, 29, 'Shannon’s stands two tiles east of the plaza');
  assert.ok(!street.props.some((prop) => prop.type === 'bldg_glass4'), 'the glass filler made room for the bar');
  const statues = street.props.filter((prop) => prop.type === 'statue');
  assert.deepEqual(statues.map((prop) => [prop.variant, prop.x, prop.y]), [['contemplation', 18, 1], ['authority', 24, 1]]);
  assert.ok(statues.every((prop) => prop.interact?.action === 'court_plaque' && prop.text?.length));
  assert.equal(street.props.filter((prop) => prop.type === 'fountain' && prop.y === 2).length, 2);
  assert.equal(street.props.filter((prop) => prop.type === 'flag' && prop.outdoor && prop.y === 1).length, 2);
  assert.ok(street.props.filter((prop) => prop.type === 'bench' && prop.y === 4).length === 0);
  assert.ok(!street.props.some(p=>p.type==='plaque' && p.y<=4));
  const door = street.portals.find((portal) => portal.to === 'great_hall');
  assert.deepEqual([door.x, door.y, door.dest.x, door.dest.y], [21, 1, 4, 17]);
  assert.notEqual(findPath(walk, street.w, street.h, street.spawn.x, street.spawn.y, 21, 1), null, 'from the pavement up the marble walk to the doors');
  assert.ok(!walk(17, 2) && !walk(25, 3), 'the fountains are solid');
  assert.ok(walk(21, 2) && walk(19, 3) && walk(16, 2), 'the walk, the paving and the lawn are open');
  const hallExit = ZONES.great_hall.portals.find((portal) => portal.to === 'street');
  assert.deepEqual([hallExit.dest.x, hallExit.dest.y], [21, 2]);
});

test('the new lounge and courtroom interactions are reachable from their entrances', () => {
  for (const zone of [ZONES.sidebar, ZONES.courtroom, ZONES.great_hall, ZONES.datacenter, ZONES.associates, ZONES.street, ZONES.office, ZONES.apartment, ZONES.corner_office, ZONES.linda_office, ZONES.conference_room, ZONES.lq_hq, ZONES.law_library, ZONES.barbershop, ZONES.steakhouse, ZONES.district_court, ZONES.widget, ZONES.depot, ZONES.tailor]) {
    const walk = (x, y) => x > 0 && y > 0 && x < zone.w && y < zone.h && zone.tile(x,y) !== 'x'
      && !zone.props.some((prop) => { const def = PROPS[prop.type]; return def.solid && x >= prop.x && x < prop.x+def.w && y >= prop.y && y < prop.y+def.h; });
    assert.ok(walk(zone.spawn.x,zone.spawn.y), `${zone.id} spawn`);
    for (const target of [...zone.props.filter((p) => p.interact), ...zone.npcs]) {
      const def = PROPS[target.type] || { w: 1, h: 1 };
      let reachable = false;
      for (let y=target.y-1; y<=target.y+def.h; y++) for (let x=target.x-1; x<=target.x+def.w; x++) {
        if (walk(x,y) && findPath(walk,zone.w,zone.h,zone.spawn.x,zone.spawn.y,x,y) !== null) reachable = true;
      }
      assert.ok(reachable, `${zone.id}: ${target.type || target.name}`);
    }
    for (const exit of zone.portals) assert.notEqual(findPath(walk,zone.w,zone.h,zone.spawn.x,zone.spawn.y,exit.x,exit.y), null);
  }
});

test('The Judicial Dome has a road only cars use, four crosswalks, and a park with a lake you can walk around', () => {
  const street = ZONES.street, walk = walkIn(street);
  const road = []; for (let x = 0; x < street.w; x++) for (let y = 0; y < street.h; y++) if (street.tile(x, y) === 'a') road.push([x, y]);
  assert.ok(road.length > 100); assert.ok(road.every(([x, y]) => !walk(x, y)), 'nobody walks in the road');
  assert.equal(street.crossings.length, 4);
  for (const { x0, x1, y0, y1 } of street.crossings) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { assert.equal(street.tile(x, y), 'c'); assert.ok(walk(x, y)); }
  // Walk on the pavement behind both tunnels without crossing the asphalt.
  const pavement = (x,y) => walk(x,y) && street.tile(x,y) === 'p';
  for (const x of [1, 122]) {
    for (let y=6; y<=10; y++) assert.ok(pavement(x,y), `sidewalk around the tunnel at ${x},${y}`);
  }
  assert.notEqual(findPath(pavement, street.w, street.h, 1,6,122,6), null);
  assert.notEqual(findPath(pavement, street.w, street.h, 1,10,122,10), null);
  assert.ok(street.props.filter(p=>p.type==='cropbed').every(p=>p.x<36), 'keep the koi pond paths open');
  assert.equal(new Set(street.props.filter(p=>p.type==='gardenisland').map(p=>p.variant)).size,7);
  const gardenPath=(x,y)=>street.tile(x,y)==='d' && walk(x,y);
  for (let x=55;x<=120;x++) for (let y=11;y<=19;y++) {
    if (street.tile(x,y)==='d') {
      assert.ok(gardenPath(x,y),`Garden path blocked at ${x},${y}`);
      assert.ok(findPath(gardenPath,street.w,street.h,66,14,x,y));
    }
  }
  const benches=street.props.filter(p=>p.interact?.action==='garden_seat');
  assert.equal(benches.length,3);
  assert.equal(street.props.filter(p=>p.type==='vegetables').length,0);
  for (const {x,y} of [{x:66,y:14}, ...benches.map(b=>b.interact.standAt)]) {
    assert.ok(walkable('street',x,y));
    assert.ok(findPath(walk,street.w,street.h,street.spawn.x,street.spawn.y,x,y));
  }
  const [data, barber, court] = ['datacenter','barbershop','district_court'].map(id => street.portals.find(p=>p.to===id));
  assert.ok(barber.x > data.x && court.x >= barber.x + 12);
  assert.ok(!street.props.some(p=>p.interact?.action === 'district_diagram' || p.type === 'districtboard'), 'the courtroom diagram board is gone');
  assert.ok(!street.props.some(p=>p.type === 'plaque' && /District Court/.test(p.title || '')), 'no directions sign');
  const lq = street.portals.find(p=>p.to==='lq_lobby');
  assert.ok(lq.x > barber.x && lq.x < court.x, 'LQ HQ stands between the barber and the District Court');
  const hq = street.props.find(p=>p.type === 'bldg_lqhq');
  assert.ok(lq.x >= hq.x && lq.x < hq.x + PROPS.bldg_lqhq.w, 'its door is on its own frontage');
  for (const type of ['fountain', 'cropbed', 'bench', 'tree', 'tropical', 'saguaro','basalt','succulent']) assert.ok(street.props.some((prop) => prop.type === type && prop.y >= 11), `park ${type}`);
  assert.ok(!street.props.some(p=>['flowerbed','planter'].includes(p.type)));
  assert.ok(!street.props.some((prop) => prop.type === 'plaque' && prop.title === 'Holmes Lake'), 'the lake sign is gone');
  assert.ok(!street.props.some((prop) => prop.type === 'plaque' && prop.title === 'The Judicial Dome Park'), 'the park sign is gone');
  // Every corner of the park paths is reachable from the law office door.
  for (const [x, y] of [[2, 14], [41, 14], [53, 14], [22, 12], [23, 13], [35, 13], [14, 11], [52, 19], [12, 17], [44, 17], [20, 13], [9, 16]]) assert.notEqual(findPath(walk, street.w, street.h, street.spawn.x, street.spawn.y, x, y), null, `park tile ${x},${y}`);
  assert.ok(!walk(9, 12), 'the pond is water');
  assert.ok(!walk(47, 16), 'the lake is water');
});

test('the District Court matches the entrance seating plan and offers judge selection at the bench', () => {
  const room = ZONES.district_court;
  const bench = room.props.find(prop => prop.interact?.action === 'district_judge');
  assert.equal(bench.interact.label, 'Select judge');
  assert.ok(!room.props.some(prop => prop.interact?.action === 'judge'));
  const { x, y } = bench.interact.standAt;
  assert.ok(findPath(walkIn(room), room.w, room.h, room.spawn.x, room.spawn.y, x, y));
  const byTitle = title => room.props.find(prop => prop.title === title);
  assert.ok(byTitle('Jury box').x < byTitle('Prosecution').x);
  assert.ok(byTitle('Prosecution').x < byTitle('Defense').x);
  assert.ok(byTitle('Defense').x < byTitle('Witness box').x);
  assert.equal(room.props.some(p=>p.type==='flag'),false);
  assert.ok(byTitle('Tim Tungsten · District Clerk').x < byTitle('Court reporter').x);
  const benches = room.props.filter(prop => prop.interact?.action === 'district_gallery');
  const rows = [...new Set(benches.map(prop => prop.y))].sort((a, b) => a - b);
  assert.deepEqual(rows.map(row => benches.filter(prop => prop.y === row).sort((a, b) => a.x - b.x).map(prop => prop.section)), [
    ['Media', 'Victims', 'US Attorney’s Office', 'Family'], ['Media', 'Victims', 'Defense', 'Public'],
    ['Media', 'Victims', 'Agents', 'Public'], ['Media', 'Public'],
  ]);
});

test('the Juris Data Center explains its machines: racks, aisles, cooling, power and the judge', () => {
  const dc = ZONES.datacenter, walk = walkIn(dc);
  assert.equal(dc.name, 'Juris Data Center'); assert.equal(dc.walls, 'steel');
  assert.ok(dc.light?.pool && dc.light.backdrop?.length === 2, 'the room is lit blue');
  assert.equal(dc.tile(9, 4), 't'); assert.equal(dc.tile(9, 9), 't'); assert.equal(dc.tile(9, 7), 'f');
  const racks = dc.props.filter((prop) => prop.type === 'serverrack');
  assert.ok(racks.length >= 36, 'rows of racks');
  assert.ok(racks.every((prop) => ['gpu', 'storage', 'network'].includes(prop.kind) && prop.label && prop.title && prop.text?.length && prop.interact?.action === 'read_plaque'), 'every rack reads as its kind of machine');
  for (const kind of ['gpu', 'storage', 'network']) assert.ok(racks.some((prop) => prop.kind === kind), kind);
  const count = (type) => dc.props.filter((prop) => prop.type === type).length;
  assert.ok(count('crac') >= 3); assert.ok(count('ups') >= 2); assert.ok(count('pdu') >= 4); assert.ok(count('suppression') >= 1); assert.ok(count('wallservices') >= 2); assert.equal(count('consoledesk'), 1);
  const plaques = dc.props.filter((prop) => prop.type === 'plaque');
  assert.ok(plaques.length >= 12);
  assert.ok(plaques.every((prop) => prop.footer === DC_FOOTER && prop.panel && prop.text.join('').length > 60));
  const tech = dc.npcs.find((npc) => npc.talk === 'dc_tech');
  assert.ok(tech?.look.robotTech && tech.wander, 'W.A.T.T. wanders the aisles');
  assert.deepEqual(dc.portals.map((portal) => [portal.to, portal.dest.x, portal.dest.y]), [['street', 46, 6]]);
  assert.ok(walkIn(ZONES.street)(46, 6), 'the data center door opens onto the pavement');
  const door = ZONES.street.portals.find((portal) => portal.to === 'datacenter');
  assert.deepEqual({ x: door.x, y: door.y }, { x: 46, y: 5 });
  assert.ok(walk(9, 13) && !walk(4, 3) && !walk(0, 5), 'spawn clear, racks and walls solid');
  assert.notEqual(findPath(walk, dc.w, dc.h, 9, 13, 9, 4), null, 'the cold aisle is reachable');
});

test('The Tudor: lobby with a lift and mailboxes, a hallway with two doors, apartments that open onto the hallway', () => {
  const { lobby, hallway, apartment } = ZONES;
  assert.equal(lobby.props.filter((prop) => prop.interact?.action === 'elevator').length, 1);
  assert.ok(lobby.props.some((prop) => prop.interact?.action === 'directory'));
  assert.equal(lobby.props.some((prop) => prop.type === 'sofa'), false, 'the lobby couch is gone');
  assert.deepEqual(lobby.npcs, []);
  const doors = hallway.props.filter((prop) => prop.type === 'aptdoor');
  assert.deepEqual(doors.map((door) => door.side), [0, 1], 'two apartments per floor');
  assert.ok(doors.every((door) => door.interact.action === 'apt_door' && walkIn(hallway)(door.x, 1)), 'each door can be reached from the corridor');
  assert.ok(hallway.props.some((prop) => prop.interact?.action === 'elevator'));
  assert.ok(walkIn(hallway)(hallway.spawn.x, hallway.spawn.y));
  assert.deepEqual(apartment.portals.map((portal) => portal.to), ['hallway']);
  assert.equal(homeHas('mattress'), false);
  setHomeView({ upgrades: ['mattress', 'cityview'], pet: { kind: 'cat', name: 'Brief' } });
  try {
    assert.equal(visitingHome(), true); assert.equal(homeHas('mattress'), true); assert.equal(homePet().name, 'Brief');
    assert.equal(apartment.props.find((prop) => prop.type === 'bigbed').visible(), true, 'a guest sees the host’s furniture');
    assert.equal(apartment.npcs.find((npc) => npc.id === 'pet').visible(), true);
  } finally { setHomeView(null); }
  assert.equal(apartment.props.find((prop) => prop.type === 'bigbed').visible(), false);
});

test('Widget, Inc. previews the in-house career past District Court without changing the lobby footprint', () => {
  const {street,widget}=ZONES;
  assert.equal(street.name,'The Judicial Dome');
  const entry=street.portals.find(p=>p.to==='widget');
  assert.ok(entry.x>street.portals.find(p=>p.to==='district_court').x);
  assert.deepEqual(entry.dest,widget.spawn);
  assert.equal(widget.name,'Widget, Inc.');
  assert.equal(widget.npcs.length,0);
  assert.match(CAMPUS.widget[2], /Lobby/);
  assert.match(entry.label, /lobby/i);
  assert.deepEqual(widget.props.filter(p=>p.interact).map(p=>p.interact.action),['widget_lift','widget_preview']);
  assert.equal(widget.portals[0].dest.x,entry.x);
  for(let x=1;x<widget.w;x++) for(let y=1;y<widget.h;y++)
    assert.equal(walkIn(widget)(x,y)&&walkable('widget',x,y),!((y===9 && [6,7].includes(x)) || (y===3 && [12,13].includes(x))));
});

test('the Widget sign responds across its face without taking over the empty floor', () => {
  const sign = ZONES.widget.props.find(p=>p.type==='widgetboard');
  const board = PROPS[sign.type];
  for (const scale of [.6, 1, 2]) {
    const view = {viewScale:scale, worldToScreen:()=>({x:320,y:210})};
    const hit = (x,y) => board.hitTest(view, sign, 320 + x*scale, 210 + y*scale);
    assert.equal(hit(-40,-106), true);
    assert.equal(hit(68,-40), true);
    assert.equal(hit(14,-78), true);
    assert.equal(hit(14,0), false);
    assert.equal(hit(86,-78), false);
  }
});

test('Shannon’s has two usable leather sofas and a reachable dartboard', () => {
  const zone=ZONES.sidebar,walk=walkIn(zone);
  assert.ok(!zone.props.some(p=>p.type==='pooltable'));
  const sofas=zone.props.filter(p=>p.type.startsWith('chesterfield'));
  assert.equal(sofas.length,2);
  assert.ok(zone.props.some(p=>p.type==='lamptable'));
  for (const sofa of sofas) {
    assert.equal(sofa.interact.action,'sidebar_sit');
    const {x,y}=sofa.interact.standAt;
    assert.ok(findPath(walk,zone.w,zone.h,zone.spawn.x,zone.spawn.y,x,y));
    assert.ok(!walk(sofa.seat.x,sofa.seat.y) && walkable(zone.id,x,y));
  }
  const board=zone.props.find(p=>p.interact?.action==='darts');
  const {x,y}=board.interact.standAt;
  assert.equal(Math.abs(board.x-x)+Math.abs(board.y-y),1);
  assert.ok(walk(x,y) && walkable('sidebar',x,y));
  assert.ok(findPath(walk,zone.w,zone.h,zone.spawn.x,zone.spawn.y,x,y));
});

test('drinking increases aim drift and reduced motion holds each offset still', () => {
  function energy(impaired) {
    let sum=0;
    for(let t=0;t<5000;t+=50) sum+=Math.hypot(...dartDrift(t,impaired,false,0))**2;
    return sum;
  }
  assert.ok(energy(true)>4*energy(false));
  assert.deepEqual(dartDrift(0,false,true,0),[0,0]);
  assert.deepEqual(dartDrift(0,true,true,0),dartDrift(500,true,true,0));
  assert.notDeepEqual(dartDrift(0,true,true,0),dartDrift(0,true,true,1));
});

test('the darts sectors score clockwise and distinguish the doubles, triples and bulls', () => {
  assert.equal(scoreDart(0,0).points,50);
  assert.equal(scoreDart(-12,0).points,25);
  assert.equal(scoreDart(0,-90).points,60);
  assert.equal(scoreDart(0,-45).points,20);
  assert.equal(scoreDart(155,0).points,12);
  assert.equal(scoreDart(-125,0).points,11);
  assert.equal(scoreDart(0,160).points,6);
  assert.equal(scoreDart(0,161).points,0);
});

test('the painted library fixtures line up with the station actions', () => {
  assert.ok(existsSync('assets/mars/readinghall.webp'));
  for (const [x,y,action] of [[335,388,'treatise'],[459,332,'reports'],[695,221,'rules'],[810,497,'compare'],[1170,559,'us_atlas'],
    [1300,247,'world_atlas'],[859,790,'exit'],[860,737,null]]) {
    // Project points on the original architectural plate back into the grid.
    assert.equal(hallTarget((y-217)/40+(x-860)/80,(y-217)/40-(x-860)/80),action);
  }
});

test('Redacre furnishings leave the pool, home amenities and exit reachable on the shared grid',()=>{
  const swim={x:7,y:4};
  assert.equal(poolDepth(MANSION,swim),0);
  assert.equal(poolDepth(VILLA_POOL,swim),1);
  assert.equal(MANSION.portals[1].villaRoom,'pool');
  assert.equal(VILLA_POOL.portals[0].villaRoom,'suite');
  assert.equal(VILLA_POOL.props.filter(p=>p.type==='poolbed').length,4);
  assert.ok(!MANSION.props.some(p=>['bookshelf','poolbed'].includes(p.type)));
  for(const room of [MANSION,VILLA_POOL]){
    const walk=walkIn(room);
    const {x,y}=room.spawn;
    assert.equal(poolDepth(room,room.spawn),0);
    const stops=room.props.map(p=>p.interact?.standAt).filter(Boolean);
    for(const end of [swim,...stops,...room.portals,...(room.poolRoom?[{x:5,y:6}]:[VILLA_POOL.portals[0].dest])]){
      const route=findPath(walk,room.w,room.h,x,y,end.x,end.y);
      assert.ok(route,'A clear path to '+end.x+','+end.y);
      assert.ok(route.every(point=>walkable(room.id,point.x,point.y)));
    }
  }
});

test('travel covers every zone and all Mars scenery ships with the game', () => {
  for (const zone of Object.values(ZONES).filter(z=>z.walls)) {
    const room = INTERIORS[zone.id];
    if(!room){assert.ok(CAMPUS[zone.id][3]&&CAMPUS[zone.id][4]&&CAMPUS[zone.id][5]>120);continue;}
    assert.ok(existsSync('assets/mars/'+room.file+'.webp'),room.file);
    for(const type of room.fixtures) assert.ok(zone.props.some(p=>p.type===type),zone.id+' / '+type);
  }
  for (const file of ['arboretum','barber','chambers','counsel','lobby-vista','observatory','tropics','sunrise','east','desert','district','chesterfield','gardenbed','conservatory','tudorbed','pillar','walnutdesk','orbital','civic','market','zenkit','port','orchard']) assert.ok(existsSync('assets/mars/'+file+'.webp'));
  assert.deepEqual(Object.keys(CAMPUS).sort(), Object.keys(ZONES).sort());
  for (const [id, [, , , left,right]] of Object.entries(CAMPUS)) {
    for (const sheet of [travelImage(id).file,...(id==='street'?['horizon','ground','garden','canopy','kitchen-garden','dome-plants']:['ground','floors',left.slice(0,-1),right.slice(0,-1)])]) {
      assert.ok(existsSync('assets/mars/'+sheet+'.webp'),sheet);
    }
  }
});

test('LQ HQ and library stations have clear approach tiles from every entrance', () => {
  const hq = ZONES.lq_hq;
  assert.equal(hq.npcs.length,0);
  assert.ok(!hq.props.some(p=>/sofa|couch/.test(p.type)));
  const library = ZONES.law_library;
  const exit = library.portals.find(p => p.to==='street').dest;
  assert.equal(ZONES.street.portals.find(p=>p.to===library.id).x,exit.x);
  assert.ok(!ZONES.street.props.some(p=>p.x===exit.x+1 && p.y===exit.y+1 && p.type==='lamppost'));
  assert.equal(hq.props.filter(p=>p.type==='discovery').length,1);
  assert.equal(hq.props.filter(p=>p.interact?.action==='lq_terminal').length,1);
  assert.ok(PROPS.bldg_lqhq.backdrop && PROPS.bldg_lqhq.w === 6);
  for (const [zone,actions] of [[hq,['ask_lq','lq_terminal']], [ZONES.law_library,['rules','compare','us_atlas','world_atlas','reports','notes']]]) {
    const walk = walkIn(zone);
    for (let y=0;y<zone.h;y++) for (let x=0;x<zone.w;x++)
      assert.equal(walkable(zone.id,x,y),walk(x,y),zone.id+' online floor plan');
    for (const action of actions) {
      const {x,y}=zone.props.find(p=>p.interact?.action===action).interact.standAt;
      assert.ok(walk(x,y),action);
      for (const p of [zone.spawn,...zone.portals])
        assert.notEqual(findPath(walk,zone.w,zone.h,p.x,p.y,x,y),null,action);
    }
  }
});

test('U.S. source records point to pinned examples with explicit coverage', () => {
  assert.match(ETHICS_ATLAS.sha, /^[0-9a-f]{40}$/);
  assert.equal(new Set(ETHICS_ATLAS.places.map(p=>p.code)).size,56);
  for (const p of ETHICS_ATLAS.places) {
    assert.ok(['Complete','Partial','Stub'].includes(p.status));
    assert.ok(p.path.startsWith('ethics-check-') && !p.path.includes('..'));
  }
});

test('Flo is a robot, the barber bench runs along the side wall, and the couch faces right', () => {
  const shop = ZONES.barbershop;
  const flo = shop.npcs.find((npc) => npc.id === 'juris_barber');
  assert.ok(flo.look.robotBarber && /Robot/.test(flo.name));
  const bench = shop.props.find((prop) => prop.type === 'benchv');
  assert.deepEqual([bench.x, bench.y, bench.facing, PROPS.benchv.w, PROPS.benchv.h], [1, 4, 'e', 1, 2]);
  assert.ok(!shop.props.some((prop) => prop.type === 'bench'));
  const sofa = ZONES.apartment.props.find((prop) => prop.type === 'sofa');
  const window = ZONES.apartment.props.find((prop) => prop.type === 'wallwindow');
  assert.equal(sofa.facing, 'e'); assert.equal(window.y, 0);
});

test('the District Court reporter is a robot without a monitor, and gallery sitters face the bench', () => {
  const room = ZONES.district_court;
  const reporter = room.npcs.find((npc) => npc.id === 'district_reporter');
  assert.ok(reporter.look.robotReporter && reporter.seated && /Robot Court Reporter/.test(reporter.name));
  const desk = room.props.find((prop) => prop.title === 'Court reporter');
  assert.deepEqual([desk.type, desk.x, desk.y], ['reporterdesk', 16, 4]);
  assert.ok(!room.props.some((prop) => prop.type === 'clerkcounter' && prop.x === 16));
  for (const bench of room.props.filter((prop) => prop.interact?.action === 'district_gallery')) {
    assert.equal(seatFacingAt(room, bench.x, bench.y), 'n', `${bench.section} row`);
    assert.equal(seatFacingAt(room, bench.x + 1, bench.y), 'n');
  }
  assert.equal(seatFacingAt(ZONES.conference_room, 4, 6), null, 'the deposition seat keeps the side view');
  assert.equal(seatFacingAt(room, 12, 20), null);
  assert.equal(facesAway('sitting', true), true); assert.equal(facesAway('walking', true), false); assert.equal(facesAway('sitting', false), false);
});

test('the Great Hall busts carry likeness hints and the robots have their own looks', () => {
  const hall = ZONES.great_hall;
  const busts = hall.props.filter((prop) => prop.type === 'bust');
  assert.ok(busts.filter((prop) => prop.look?.wig).length >= 3);
  assert.ok(busts.some((prop) => prop.look?.beard) && busts.some((prop) => prop.look?.moustache) && busts.some((prop) => prop.look?.bald));
  assert.equal(busts.find((prop) => prop.short === 'MARSHALL').look, undefined);
});

test('the catalog, fitting mirror, career preview and exhibit viewer have reachable dedicated stations', () => {
  const actions = id => ZONES[id].props.map(prop => prop.interact?.action);
  assert.ok(!actions('apartment').includes('shop_apartment'));
  for (const [id, action] of Object.entries({depot:'shop_apartment', tailor:'tailoring', widget:'widget_preview', conference_room:'exhibit_tv'})) {
    const zone = ZONES[id];
    const {x,y} = zone.props.find(prop => prop.interact?.action === action).interact.standAt;
    assert.ok(walkable(id,x,y));
    assert.ok(findPath(walkIn(zone), zone.w, zone.h, zone.spawn.x, zone.spawn.y, x, y)?.length, id);
  }
  for (const id of ['corner_office','linda_office','courtroom','district_court']) {
    const desks = ZONES[id].props.filter(p => ['executivedesk','clerkcounter'].includes(p.type));
    assert.ok(desks.length && desks.every(d => d.screen === 'n'), id);
  }
  const east = ZONES.street.props.filter(prop => prop.x >= 57 && prop.y >= 10);
  assert.equal(east.filter(prop => prop.type === 'bench').length, 1);
  assert.equal(east.filter(prop => prop.type === 'vegetables').length, 0);
  assert.equal(new Set(east.filter(p => p.type === 'gardenisland').map(p => p.variant)).size, 7);
});
