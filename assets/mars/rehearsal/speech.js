// One set of speech rules for the game bundle and the isolated file://
// practice frame. No speech engine, case data or user input lives here.
(function(root) {
'use strict';

// Quality ranking by name: the platforms label their better voices.
const PREMIUM = /premium|enhanced|natural|neural|siri|wavenet|studio|journey|\(hd\)/i;
const GOOD = /google|microsoft|aria|jenny|guy|libby|sonia|ryan|samantha|daniel|karen|moira|tessa|ava|allison|susan|tom|oliver|serena|kate/i;
const NOVELTY = /compact|espeak|eloquence|zarvox|bells|boing|bubbles|cellos|whisper|trinoids|albert|bad news|good news|bahh|jester|organ|superstar|wobble|junior|kathy|ralph|hysterical|deranged|rocko|shelley|grandma|grandpa|\bflo\b|sandy|reed|eddy|fred|novelty|pipe organ/i;
function rankVoice(voice) {
  const name = String(voice?.name || ''), lang = String(voice?.lang || '');
  let score = 0;
  if (PREMIUM.test(name)) score += 4;
  if (GOOD.test(name)) score += 2;
  if (NOVELTY.test(name)) score -= 6;
  if (/^en[-_](us|gb)/i.test(lang)) score += 1;
  if (voice?.default) score += 0.3;
  return score;
}

// Pick a voice for a persona: English, matching the hinted gender by name when
// the platform says so, the best-ranked tier, then spread across that tier by a
// stable hash so two witnesses do not share a voice when they need not.
const FEMALE_HINTS = /samantha|victoria|karen|moira|tessa|fiona|allison|ava|susan|zira|female|woman|serena|kate|anna|emma|joanna|salli|kendra|kimberly|ivy|amy|nicole|aria|jenny|libby|sonia|zoe|nicky|siri voice 1|siri voice 2/i;
const MALE_HINTS = /daniel|alex|fred|tom|lee|oliver|rishi|aaron|arthur|gordon|david|mark|george|\b(?:male|man)\b|james|matthew|joey|justin|brian|russell|guy|ryan|thomas|william|evan|nathan|siri voice 3|siri voice 4/i;
function hash(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function chooseVoice(voices, { key = 'default', gender = null, castSlot } = {}) {
  const english = voices.filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang || ''));
  const available = english.length ? english : voices;
  const natural = available.filter(voice => !NOVELTY.test(voice.name));
  const pool = natural.length ? natural : available;
  if (!pool.length) return null;
  const hinted = gender === 'female' ? pool.filter((voice) => FEMALE_HINTS.test(voice.name) && !MALE_HINTS.test(voice.name))
    : gender === 'male' ? pool.filter((voice) => MALE_HINTS.test(voice.name) && !FEMALE_HINTS.test(voice.name)) : [];
  const candidates = hinted.length ? hinted : pool;
  // For a back-and-forth scene, distribute the speakers across the
  // available natural voices, even if one voice outranks all the others.
  if (Number.isInteger(castSlot)) {
    const distinct = new Map();
    for (const voice of candidates) distinct.set(voice.name, voice);
    const cast = [...distinct.values()].sort((a, b) => rankVoice(b) - rankVoice(a) || a.name.localeCompare(b.name));
    // Prefer the high-quality cast if the device has enough voices for a
    // conversation. Keep different speakers distinct on smaller devices.
    const premium = cast.filter(voice => PREMIUM.test(voice.name));
    const voicesForScene = premium.length >= 2 ? premium : cast;
    return voicesForScene[castSlot % voicesForScene.length];
  }
  const best = Math.max(...candidates.map(rankVoice));
  const tier = candidates.filter((voice) => rankVoice(voice) === best);
  return tier[hash(key) % tier.length];
}

// Text as it should be read aloud: citations in words, dashes as pauses.
function spokenForm(text) {
  return String(text ?? '')
    .replace(/Fed\. R\. Civ\. P\./g, 'Federal Rule of Civil Procedure')
    .replace(/Cal\. Code Civ\. Proc\./g, 'California Code of Civil Procedure')
    .replace(/§§\s*/g, 'sections ').replace(/§\s*/g, 'section ')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, ', ').replace(/\s+/g, ' ').trim();
}
// Keep titles, times, initials and decimals intact. "Ms. Goodman" and
// "2 a.m. round" both occur in the conference-room questions.
function sentences(text) {
  const parts = [];
  for (const part of String(text ?? '').match(/\S[\s\S]*?(?:[.!?…]+["')\]]*(?=\s|$)|$)/g) || []) {
    if (/\b(?:Mr|Mrs|Ms|Dr|Prof|Jr|Sr|vs?|[ap]\.m|[A-Z])\.$/i.test(parts.at(-1) || '')) parts[parts.length-1] += ' ' + part;
    else parts.push(part);
  }
  return parts;
}

// Let the engine phrase short sentences together. Bound long readings so a
// stalled voice can recover without waiting for an entire paragraph.
function phrases(text, limit = 160) {
  if (text.length <= limit) return [text];
  const parts = [];
  for (let sentence of sentences(text)) {
    while (sentence.length > limit) {
      // Keep the thought together. If a long line has a comma or a natural
      // clause break, breathe there instead of mid-phrase at the byte limit.
      const prefix = sentence.slice(0, limit + 1);
      const cut = [...prefix.matchAll(/(?<=[,;:]) | (?=(?:but|because|although|unless|and|or|if) )/gi)]
        .filter(m => m.index >= limit * .35 && sentence.length - m.index > 24).at(-1)?.index
        ?? sentence.lastIndexOf(' ', limit);
      const end = cut > 0 ? cut : limit;
      parts.push(sentence.slice(0, end));
      sentence = sentence.slice(end).trimStart();
    }
    if (parts.length && parts.at(-1).length + 1 + sentence.length <= limit) parts[parts.length - 1] += ' ' + sentence;
    else parts.push(sentence);
  }
  return parts;
}

// Gender, cast and pitch are fictional. Timing comes from the caller's
// evidence window. A blind brief can use only its own packet's figures.
const cast = {
  'scj-109':[0,.99], 'scj-106':[1,.97], 'scj-110':[2,1],
  'scj-111':[0,1.01], 'scj-112':[1,.99], 'scj-113':[3,.98],
  'scj-114':[4,1.01], 'scj-115':[2,1.02], 'scj-116':[3,1],
};
function benchVoice(id, {wpm, articulation, gap} = {}, speed = 1) {
  const [castSlot, pitch] = cast[id] || [0, 1];
  const female = ['scj-111','scj-112','scj-115','scj-116'].includes(id);
  // Engines differ in base speaking speed and already pause at punctuation.
  const rate = pace => Math.max(.91, Math.min(1.1, 1 + ((pace || 165) - 165) / 300)) * speed;
  return {key:'court-'+id, gender:female?'female':'male', castSlot, pitch, court:true,
    rate:rate(wpm), movingRate:rate(articulation || wpm),
    pauseMs:Math.max(60, Math.min(280, (gap || 400) - 270)) / speed};
}

// Change pronunciation only. Preserve the printed record and citations.
function courtWords(text) {
  return spokenForm(text)
    .replace(/\bv(?:s)?\. /gi, 'versus ')
    .replace(/\bU\.\s*S\.\s*C\./g, 'United States Code')
    .replace(/\bU\.\s*S\.(?=\s*\d)/g, 'United States Reports ')
    .replace(/\bU\.\s*S\.(?=\s+[A-Z])/g, 'United States')
    .replace(/\bNo\. (?=\d)/g, 'number ')
    .replace(/\be\.\s*g\.,?/gi, 'for example,')
    .replace(/\bi\.\s*e\.,?/gi, 'that is,')
    .replace(/\s*--+\s*/g, ', ').replace(/\s+,/g, ',').replace(/(?:,\s*){2,}/g, ', ')
    .replace(/^,\s*|,\s*$/g, '').replace(/\s+/g, ' ').trim();
}

function speechPlan(text, persona) {
  const words = persona.court ? courtWords(text) : spokenForm(text);
  if (!words) return [];
  const parts = persona.pauseMs ? sentences(words).flatMap(s => phrases(s)) : phrases(words);
  return parts.map((phrase, i) => {
    const more = i + 1 < parts.length;
    const end = /[.!?…]["')\]]*$/.test(phrase);
    let rate = persona.rate, pause = end && more ? persona.pauseMs : 0;
    if (persona.court) {
      // Let a setup run into the question. Give the closing question room
      // to land and allow a shorter breath inside a long sentence.
      if (more && persona.movingRate) rate = (rate + persona.movingRate) / 2;
      if (/\?["')\]]*$/.test(phrase)) rate *= .975;
      if (!end && more && /[,;:]$/.test(phrase)) pause = (persona.pauseMs || 100) * .45;
    }
    return {text:phrase, rate, pause};
  });
}

root.LawScapeSpeech = Object.freeze({ hash, chooseVoice, rankVoice, spokenForm, sentences, benchVoice, speechPlan });
})(globalThis);
