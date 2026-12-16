// Easter eggs, not credentials. The first digest travels with the action,
// the second keeps both the phrases and usable submissions out of the bundle.
import { equipCosmetic } from './apprenticeship.js';

const seals = new Map([
  ['aa9fc30e4d502a3833ba25e1153dc41aa68b7061b64bdcb92bace2846885cbe0', 5000],
  ['2ac3570382d3bb274d8cef28ee38d8c9a7c01284e871872656bbfd87c6e8ed1b', 5000],
  ['860c7917f3a1dd8005b36f53a84a2c5dd948f74060971cde1c5a25747b02d81d', 50000],
  ['938f9062834828439affd924fb015ea98454659275dca7d84cd2e754b172517c', 'hat-wizard'],
  ['c59965bb0ed9795132f148e41fb8c5d6187513dd57ffb66902bd48fe1678e042', 'broom'],
  ['8e7a6f0e479cf18b6b7b85b5d6a044688dee93df28f7609f81f03a7f6c76dd3a', 'teleport'],
]);

async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export function sealPhrase(phrase) {
  return digest(phrase.toLowerCase().replace(/\s+/g, ''));
}

export async function verifyWrit(proof) {
  if (typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof)) return null;
  return seals.get(await digest(proof)) ?? null;
}

// Look only at whole words in an accepted line of chat. Try up to three
// adjacent words, including joined spellings. Only matches go to the account.
export async function chatWrits(text, verify = verifyWrit) {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}_]+/gu) || [];
  const candidates = new Set();
  for (let i = 0; i < words.length; i++) {
    let phrase = '';
    for (let j = i; j < words.length && j < i + 3; j++) {
      phrase += words[j];
      if (phrase.length > 15) break;
      if (phrase.length >= 7) candidates.add(phrase);
    }
  }
  const line = words.join('');
  const matches = await Promise.all([...candidates].map(async phrase => {
    const proof = await sealPhrase(phrase);
    return { proof, reward: await verify(proof), standalone: phrase === line };
  }));
  // A repeated phrase or an alternate spelling counts once per message.
  const found = new Map();
  for (const { proof, reward, standalone } of matches) {
    if (reward != null && !found.has(reward)) found.set(reward, { proof, standalone });
  }
  return [...found.values()];
}

// Only the verified result in the action context can select a reward.
export function redeemWrit(player, action, { writ }) {
  if (player.runStatus !== 'active' || player.ethics <= 0) throw new Error('This run has ended.');
  if (action.runId !== player.runId) throw new Error('This message belongs to a different save.');
  if (typeof writ === 'number') {
    // Spellings share a reward. Keep the claim with the character, independent
    // of the wallet balance, chat history and request retry ledger.
    if (player.claimedGoldWrits.includes(writ)) return { alreadyClaimed: writ };
    player.claimedGoldWrits.push(writ);
    player.gold += writ;
    return { gold: writ };
  }
  if (writ === 'teleport') {
    player.teleport = true;
    return { teleport: true };
  }
  if (writ === 'hat-wizard' || writ === 'broom') {
    const owned = player.apprenticeship.cosmetics;
    if (!owned.includes(writ)) owned.push(writ);
    if(writ==='hat-wizard' && (player.guestVisit||!['tailor','apartment'].includes(player.zone)))return {id:writ,worn:false};
    return equipCosmetic(player, writ, true);
  }
  throw new Error('Motion denied. Try another phrase.');
}
