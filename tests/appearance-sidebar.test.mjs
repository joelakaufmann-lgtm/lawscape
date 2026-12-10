import test from 'node:test';
import assert from 'node:assert/strict';
import { Actor } from '../js/entities/actor.js';
import { PAL } from '../js/engine/palette.js';
import { normalizeAppearance, appearanceLook, randomAppearance, randomGender, HAIR_STYLES, FACIAL_HAIR, HAIR_COLORS, TIE_COLORS } from '../js/data/appearance.js';
import { SIDEBAR_ROOM, SHANNONS_PLAQUE } from '../js/data/sidebar.js';
import { ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { freshState, state, save, load, reset, normalizeSave } from '../js/state.js';

test('appearance migration preserves existing styles and defaults all genders to trousers', () => {
  for (const gender of ['female', 'male', 'nonbinary']) {
    for (let hairStyle = 0; hairStyle < 6; hairStyle++) {
      const migrated = normalizeAppearance({ gender, hairStyle, hair: hairStyle, skin: 4, suitColor: PAL.suits[3], glasses: true });
      assert.equal(migrated.outfit, 'trousers');
      assert.equal(migrated.hairStyle, hairStyle);
      assert.equal(migrated.hair, hairStyle);
      assert.equal(migrated.suitColor, PAL.suits[3]);
      assert.equal(migrated.glasses, true);
      assert.equal(normalizeAppearance({ ...migrated, gender, outfit: 'skirt' }).outfit, 'skirt');
    }
  }
  assert.equal(HAIR_STYLES[2], 'Low ponytail');
  assert.equal(HAIR_COLORS.length, PAL.hair.length);
  assert.equal(TIE_COLORS.length, PAL.ties.length);
  assert.deepEqual(normalizeAppearance({ hair: -1, hairStyle: 1000, facialHair: '5', eye: NaN, outfit: 'invalid', tieColor: 'url(bad)' }), normalizeAppearance());
});

test('custom colors and accessories map consistently to the world and preview', () => {
  const input = { ...normalizeAppearance(), hairStyle: 15, hair: 17, facialHair: 6, eye: 4, outfit: 'skirt', tieColor: PAL.ties[5], shirtColor: PAL.shirts[2] };
  const look = appearanceLook(input);
  assert.equal(look.tie, PAL.ties[5]); assert.equal(look.shirt, PAL.shirts[2]);
  assert.equal(look.hairStyle, 15); assert.equal(look.facialHair, 6); assert.equal(look.outfit, 'skirt');
  assert.equal(appearanceLook(input, ['tie-brass']).tie, '#cba64b');
  assert.equal(input.tieColor, PAL.ties[5], 'equipping a reward must preserve the chosen base color');
  const dressed = appearanceLook(input, ['sunglasses', 'outfit-gown', 'necklace-pearl', 'wig-powdered', 'watch-gold', 'bogus']);
  assert.equal(dressed.sunglasses, true); assert.equal(dressed.formal, 'gown'); assert.equal(dressed.wig, true);
  assert.equal(typeof dressed.necklace, 'string'); assert.equal(typeof dressed.watch, 'string');
  assert.equal(appearanceLook(input).formal, undefined);
});

test('the creator randomiser only produces valid appearances and varies with the rng', () => {
  const mulberry = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const styles = new Set(), outfits = new Set(), genders = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const rng = mulberry(seed);
    const look = randomAppearance(rng);
    assert.deepEqual(normalizeAppearance(look), look);
    styles.add(look.hairStyle); outfits.add(look.outfit); genders.add(randomGender(rng));
  }
  assert.ok(styles.size > 4 && outfits.size === 2 && genders.size === 3);
  assert.deepEqual(normalizeAppearance(randomAppearance(() => 0.999999)), randomAppearance(() => 0.999999));
  assert.equal(randomAppearance(() => 0).hairStyle, 0);
});

test('all hair, beard, outfit and pose branches render finite coordinates with balanced canvas state', () => {
  let depth = 0, calls = 0;
  const context = new Proxy({}, {
    get: (_target, key) => (...args) => {
      if (key === 'save') depth++;
      if (key === 'restore') { depth--; assert.ok(depth >= 0); }
      for (const value of args.flat()) if (typeof value === 'number') assert.ok(Number.isFinite(value), `${key} received ${value}`);
      if (key === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0);
      calls++;
    },
    set: (_target, key, value) => { if (key === 'fillStyle' || key === 'strokeStyle') assert.equal(typeof value, 'string'); return true; },
  });
  for (let hairStyle=0; hairStyle<HAIR_STYLES.length; hairStyle++) for (let facialHair=0; facialHair<FACIAL_HAIR.length; facialHair++) {
    for (const outfit of ['trousers','skirt']) for (const pose of ['stand','walk','sit']) for (const facing of [-1,0,1]) for (const formal of [null,'tuxedo','gown']) {
      const accessories = { formal, wig: hairStyle % 2 === 0, necklace: '#f1ecdf', sunglasses: facialHair % 3 === 0, earrings: '#e6c45c', watch: '#c9a53a', pocketSquare: '#d9b656' };
      const actor = new Actor(0,0,{ ...appearanceLook({ hairStyle, facialHair, outfit, hair: hairStyle % PAL.hair.length, faceShape: facialHair % 3, glasses: facialHair % 2 === 1 }), ...accessories, previewSeat: true, badge: true });
      actor.facing = facing;
      if (pose === 'walk') actor.setPath([{x:1,y:0}]);
      if (pose === 'sit') actor.activity = 'sitting';
      actor.draw(context,0,0,.8,true);
      assert.equal(depth,0);
    }
  }
  assert.ok(calls > 10000);
});

test('Shannon’s keeps no lounge notes any more, and the brass plaque above the taps reads in full', () => {
  const saved = normalizeSave({ sidebar: { topic: 'writing', drafts: { writing: 'x' } }, outfit: 'trousers' });
  assert.equal('sidebar' in saved, false);
  assert.equal('sidebar' in freshState(), false);
  assert.equal(SIDEBAR_ROOM.title, 'Shannon’s');
  assert.equal(SHANNONS_PLAQUE.subtitle, 'Established Over Counsel’s Strongest Objections');
  assert.equal(SHANNONS_PLAQUE.text.length, 4);
  assert.match(SHANNONS_PLAQUE.text[0], /David M\. Shannon \(1955–2019\)/);
  assert.match(SHANNONS_PLAQUE.text[3], /I told you so/);
  const plaque = ZONES.sidebar.props.find((prop) => prop.type === 'goldplaque');
  assert.ok(plaque && plaque.y === 0 && plaque.panel && plaque.interact.action === 'read_plaque' && plaque.text === SHANNONS_PLAQUE.text);
  assert.equal(PROPS.goldplaque.solid, false, 'it hangs on the wall');
  assert.ok(!ZONES.sidebar.props.some((prop) => prop.type === 'topictable'));
});
