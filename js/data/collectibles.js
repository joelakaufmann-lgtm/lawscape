// The Depot, wardrobe, BarMail and account service share these prices and goals.
// Only items with a look belong in the public outfit. The rest are home upgrades.
export const COLLECTIBLES = [
  { id:'hat-silver-state', label:'Silver State Cowboy Hat', price:0, slot:'head', look:{hat:'cowboy'},
    unlock:{pack:'nv', correct:10}, note:'Cream felt with a curled brim and a silver band. Earn it in Nevada.' },
  { id:'shades-vegas', label:'Vegas After Dark Sunglasses', price:150, slot:'shades', look:{sunglasses:'vegas'},
    note:'Purple mirrored lenses in gold frames. Catch the lights on Juris Avenue.' },
  { id:'boots-texas', label:'Texas Cowboy Boots', price:0, slot:'feet', look:{boots:true},
    unlock:{pack:'tx', correct:10}, note:'Chestnut leather, silver tips and a heel click with every stride.' },
  { id:'tie-bolo', label:'Turquoise Bolo Tie', price:100, slot:'tie', look:{bolo:true,tie:'#2ba798'},
    note:'A turquoise cabochon on braided cord, finished with silver tips.' },
  { id:'case-ny', label:'New York Luxury Briefcase', price:300, slot:'case', look:{briefcase:'#151820',monogram:true},
    unlock:{pack:'ny', correct:10}, note:'Black leather embossed with an alligator pattern and your initials in gold.' },
  { id:'board-california', label:'California Convertible Hoverboard', price:1500, slot:'board', look:{sunsetBoard:true},
    unlock:{pack:'ca', correct:10}, note:'Ride a sunset deck with a glowing trail. Includes the board. No base model needed.' },
  { id:'neon', label:'Objection! Neon Sign', price:350, note:'A red neon welcome for your apartment. Flashes when a guest arrives.' },
  { id:'pet-suit', label:'Pet Attorney Outfit', price:500, requires:'pet',
    note:'A miniature suit and tie for your cat or dog. Switch the powdered wig on or off.' },
  { id:'aquarium', label:'Martian Aquarium', price:750,
    note:'A living hologram of each species you’ve caught at Tudor Pond. The fish stay in the pond.' },
  { id:'butler', label:'Personal Robot Butler', price:3000,
    note:'Choose a name for your butler. Greets visitors and serves you coffee at either home.' },
  { id:'degree', label:'Golden Law Degree', price:1000, unlock:{correct:100},
    note:'Your name on a framed University of Mars School of Law diploma.' },
  { id:'mansion', label:'Beach Front Villas', price:25000, requires:'redacre',
    note:'Build a seaside suite with a private reading desk and a separate pool room with sun loungers. Enter at Redacre.' },
];

export function collectible(id) { return COLLECTIBLES.find(item => item.id === id); }
export function tailorItem(item) { return item.id==='pet-suit'||!!item.look&&item.slot!=='board'; }

export function ownsCollectible(player, item) {
  return (item.look ? player.apprenticeship.cosmetics : player.upgrades).includes(item.id);
}

export function goalsFor(player, item) {
  const goals = [];
  const {unlock, requires, price} = item;
  if (unlock) {
    const pack = unlock.pack;
    const place = {nv:'Nevada', tx:'Texas', ny:'New York', ca:'California'}[pack];
    goals.push({label:place ? 'Correct in '+place : 'Correct answers', value:pack ? player.packCorrect?.[pack] || 0 : player.correctDone, target:unlock.correct});
  }
  if (requires === 'redacre') goals.push({label:'Own Redacre', value:Number(player.redacreDay != null), target:1});
  if (requires === 'pet') goals.push({label:'Adopt a pet', value:Number(!!player.pet), target:1});
  if (price) goals.push({label:'Gold', value:player.gold, target:price});
  return goals;
}

export function tidyWishlist(player) {
  const saved = Array.isArray(player.wishlist) ? player.wishlist : [];
  player.wishlist = [...new Set(saved)].filter(id => {
    const item = collectible(id);
    return item && !ownsCollectible(player, item);
  });
}

export function hasBoard(player) {
  const worn = player.apprenticeship?.equipped;
  return !!(player.board || worn?.includes('board-california') || worn?.includes('broom'));
}

// The broom and both hoverboards share a mount slot and the same outdoor rules.
export function rideSpeed(broom) { return broom ? 16 : 6; }
