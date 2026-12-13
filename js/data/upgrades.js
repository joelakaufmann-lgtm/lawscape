// Upgrade catalogs, priced in gold earned from BarMail ethics scenarios.
// Effects are applied in main.js (gold/damage math) and js/world/zones.js
// (visual prop changes).
import { COLLECTIBLES } from './collectibles.js';
import { painting } from './paintings.js';
import { MUSIC_DEVICES } from './soundtrack.js';

// Portable equipment never appears in the home inventory sent to guests.
export const HEADPHONES = {
  id: 'headphones', name: MUSIC_DEVICES.headphones.name, cost: 500,
  desc: 'Pick a track in Settings and keep listening privately as you travel. Headphones pause in court.',
};

export const OFFICE_UPGRADES = [
  { id: 'monitor', name: 'Second Monitor', cost: 60,
    desc: '+15% gold from correct answers. A second screen appears on your desk.' },
  { id: 'subscription', name: 'Ethics Treatise Shelf', cost: 250,
    desc: 'Unlock the treatises at the Law Library and research from your firm desk. Search the state rules, MPRE study index, Canadian Model Code and SRA Standards. Required for Riley’s paid ethics hints.' },
  { id: 'liz_chair', name: 'New Chair for Liz Loza', cost: 250,
    desc: '+10 max Ethics. Replaces the broken chair Liz has been balancing on since 1987.' },
  { id: 'associates_speakers', name: MUSIC_DEVICES.associates_speakers.name, cost: 250,
    desc: 'Install a stereo on the Associates’ Floor. Choose your study music or switch it off for quiet work.' },
  { id: 'houseplants', name: 'Houseplants', cost: 500,
    desc: 'Maybe this will cheer Liz up. Adds greenery and slightly improves her mood.' },
  { id: 'espresso', name: 'Espresso Machine', cost: 1000,
    desc: 'Pull a shot in the main office to restore 5 Ethics (90-second cooldown) and sober up instantly.' },
  { id: 'paralegal', name: 'Paralegal Upgrade — Riley Readsalot', cost: 2000,
    desc: 'Riley halves Ethics damage from wrong answers. With the treatise shelf, Riley can research a relevant-rule hint for 100 gold.' },
  { id: 'work_phone', name: 'Work Phone', cost: 2000,
    desc: 'Open the full BarMail inbox anywhere: ethics practice, writing assignments, and partner replies. Jim can now find you at the bar.' },
  { id: 'snack_fridge', name: 'Office Snack Fridge', cost: 2000,
    desc: 'A stocked fridge in the main office. Grab a snack to restore 8 Ethics (two-minute cooldown). Liz will have opinions about the yoghurt.' },
];

export const APARTMENT_UPGRADES = [
  { id: 'mattress', name: 'Better Mattress', cost: 80,
    desc: '+20 max Ethics and a proper queen bed with a real headboard. A principled attorney is a well-rested attorney.' },
  { id: 'apartment_speakers', name: MUSIC_DEVICES.apartment_speakers.name, cost: 250,
    desc: 'Choose the music at home in The Tudor and Redacre. Guests hear your selection when they visit.' },
  { id: 'coffee', name: 'Coffee Machine', cost: 500,
    desc: 'Drink a cup to restore 2 Ethics. Clarity in a cup.' },
  { id: 'leather_couch', name:'Leather Couch', cost:400,
    desc:'A button-tufted cognac leather sofa with brass trim. Delivered to the right side of your apartment.' },
  { id: 'homedesk', name: 'Clock', cost: 260,
    desc: 'Adds a wall clock. Keeping a healthy sleep schedule makes bed rest restore +10 more Ethics.' },
  { id: 'kitchen', name: 'Kitchen Upgrade', cost: 400,
    desc: '+10 max Ethics and faster rest. Cook a meal for 5 gold to restore 30 Ethics.' },
  { id: 'cityview', name: 'City View Apartment', cost: 1200,
    desc: '+25% gold from correct answers. Adds a skyline window and a couch where you can sit and enjoy the view.' },
];

// Preserve the saved rack ID. It is sold as optional Tailor furniture.
export const TAILOR_FURNITURE = [
  {id:'wardrobe_rack',name:'Brass Suit Rail',cost:160,
    desc:'Display tailored suits in your walnut wardrobe at home. You can wear formal outfits with or without the rail.'},
];
export const DEPOT_FURNITURE = COLLECTIBLES.filter(item => !item.look)
  .map(item => ({id:item.id, name:item.label, cost:item.price, desc:item.note}));
export const HOME_FURNITURE = [...APARTMENT_UPGRADES,...TAILOR_FURNITURE,...DEPOT_FURNITURE];

export function findUpgrade(id) {
  if (id === HEADPHONES.id) return HEADPHONES;
  return OFFICE_UPGRADES.find((u) => u.id === id) || HOME_FURNITURE.find((u) => u.id === id) || painting(id);
}

// Aggregate bonuses from owned upgrades.
export function bonuses(upgrades) {
  const has = (id) => upgrades.includes(id);
  return {
    goldMult: 1 + (has('monitor') ? 0.15 : 0) + (has('cityview') ? 0.25 : 0),
    goldFlat: 0,
    streakHealBonus: 0,
    restHeal: 15 + (has('homedesk') ? 10 : 0),
    restCooldownMs: has('kitchen') ? 120_000 : 240_000,
  };
}
