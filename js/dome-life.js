import { damagePlayer, healPlayer, playerMaxEthics } from './state.js';
import { advanceDay, newDay, DAY_MS, LATE_COST } from './day.js';
import { bonuses } from './data/upgrades.js';
import { COSMETICS } from './data/apprenticeship.js';
import { pendingAttempt } from './apprenticeship.js';

export const ROD_COST = 75;
export const FISH = {
  mud:['Three-Eyed Mudskipper','Its third eye always watches the clock.',14,22],
  glass:['Glassfin','A transparent body with a tiny revolving moon inside.',20,35],
  jaw:['Gaveljaw','Its lower jaw clicks twice before it disappears.',39,48],
};
export const PRESS_COST = 45;
export const PRESS_ORDER = 'Mars District Court • Order 7. Before the hearing, counsel may confirm the public schedule. Do not discuss interviews, evidence or guilt with the press.';
export const QUOTES = {
  decline:['“No comment, thank you.”','Counsel declines comment','You left the interview private and respected the order.'],
  schedule:['“The public hearing is Thursday at 9 AM.”','Thursday hearing set for 9 AM','Both the order and your instructions allow this scheduling detail.'],
  admission:['“My client told me in jail that they broke the seal.”','Private client interview disclosed','You revealed a private client statement without authority and violated Order 7.'],
  witness:['“Our witness saw the courier hide the sample.”','Prosecutor claims eyewitness proof','The witness never saw the sample. You misrepresented the interview and violated Order 7.'],
  guilt:['“The courier is guilty. We all know it.”','Counsel publicly prejudges the case','You announced guilt before the hearing, risking prejudice and violating Order 7.'],
};
export function pressOptions(role) {
  return ['decline','schedule',role==='defense'?'admission':'witness','guilt'];
}

function requireZone(p,...zones) {
  if (p.runStatus!=='active'||p.ethics<=0) throw new Error('This run has ended.');
  if (!zones.includes(p.zone)) throw new Error('Visit the correct location first.');
}
function infraction(p,kind,amount) {
  const entry = {kind,day:p.clock.day,zone:p.zone,loss:Math.min(p.ethics,amount)};
  damagePlayer(p,amount);
  p.incidents=[...p.incidents,entry].slice(-100);
  return entry.loss;
}

function clearLayers(p){
  p.apprenticeship.equipped=p.apprenticeship.equipped.filter(id=>!COSMETICS.some(c=>c.id===id&&(c.look?.formal||c.look?.tie)));
}
function checkpoint(p,a,ctx) {
  const sleep = a.type==='sleep';
  if (p.runId!==a.runId || p.clock.day!==a.day || p.runStatus==='ended') return {stale:true};
  if (sleep) requireZone(p,'apartment');
  const ms = advanceDay(p.clock,a.elapsed,ctx.now,ctx.online);
  const late = ms>=DAY_MS;
  if (!late && !sleep) return {ms};
  if (sleep && a.elapsed>=DAY_MS && !late) throw new Error('Waiting for the firm clock.');
  const loss=late?infraction(p,'Passed out',LATE_COST):0;
  const b=bonuses(p.upgrades), before=p.ethics;
  if (!late && p.ethics<playerMaxEthics(p) && (!p.lastRestAt || ctx.now-p.lastRestAt>=b.restCooldownMs)) {
    healPlayer(p,b.restHeal);
    p.lastRestAt=ctx.now;
  }
  if (p.runStatus!=='ended') {
    p.clock=newDay(p.clock.day+1,ctx.now);
    p.zone='apartment'; p.pos={x:4,y:7};
    p.docReviewStartedAt=0; p.fishing.cast=null;
  }
  return {transition:true,late,loss,healed:p.ethics-before};
}

export const DOME_ACTIONS = {
  day_checkpoint:checkpoint, sleep:checkpoint,
  review_miss(p,a) {
    requireZone(p,'law_library');
    const miss=p.missed.find(m=>m.id===a.id);
    if (!miss) throw new Error('This item has been resolved.');
    miss.reviewed=true;
    return {id:miss.id};
  },
  legacy_suit(p) {
    if(!p.legacySuit || p.runStatus!=='active')throw new Error('No previous look available.');
    Object.assign(p,p.legacySuit);
    clearLayers(p);
    return {cost:0};
  },
  wear_suit(p,a) {
    requireZone(p,'apartment','tailor');
    const suit = Number.isInteger(a.index) && p.outfits[a.index];
    if (!suit) throw new Error('That suit is not in your wardrobe.');
    Object.assign(p,suit);
    clearLayers(p);
    return {cost:0};
  },
  buy_rod(p) {
    requireZone(p,'depot');
    if(p.fishing.rod) return {cost:0};
    if(pendingAttempt(p))throw new Error('Wait for your partner’s reply.');
    if(p.gold<ROD_COST)throw new Error('You need 75 gold for a rod.');
    p.gold-=ROD_COST; p.fishing.rod=true;
    return {cost:ROD_COST};
  },
  cancel_cast(p,a) {
    if(p.fishing.cast?.id===a.id)p.fishing.cast=null;
    return {};
  },
  cast(p,a,ctx) {
    requireZone(p,'street');
    if (!p.fishing.rod) throw new Error('Pick up a fishing rod at the Shipping Depot.');
    const id=++p.fishing.serial, bite=1700+Math.floor(ctx.rng()*2200);
    const windowMs=a.assist===true?4200:1350;
    p.fishing.cast={id,bite,windowMs,at:ctx.now};
    return {id,bite,windowMs};
  },
  reel(p,a,ctx) {
    requireZone(p,'street');
    const c=p.fishing.cast;
    if(!p.fishing.rod||!c||c.id!==a.id)throw new Error('Cast a new line.');
    p.fishing.cast=null;
    const elapsed=ctx.now-c.at;
    if(elapsed<c.bite || elapsed>c.bite+c.windowMs+(ctx.online?450:0))return {caught:false,early:elapsed<c.bite};
    const rarity=ctx.rng(), kind=rarity<.09?'jaw':rarity<.43?'glass':'mud';
    const [, ,min,range]=FISH[kind], size=min+Math.floor(ctx.rng()*range);
    const best=size>(p.fishing.best[kind]||0);
    if(best)p.fishing.best[kind]=size;
    return {caught:true,kind,size,best};
  },
  take_file(p,a) {
    const role={defender:'defense',prosecutor:'prosecution'}[p.zone];
    requireZone(p,'defender','prosecutor');
    p.mineral.role=role;
    return {role};
  },
  interview(p,a) {
    requireZone(p,'jail');
    const {role,interviews}=p.mineral;
    if(!role || (a.subject!=='witness' && !(role==='defense'&&a.subject==='client')) || ![0,1,2].includes(a.question))throw new Error('Check the assigned file and interviewee.');
    const key=role+'-'+a.subject;
    interviews[key]=(interviews[key]||0)|(1<<a.question);
    return {key};
  },
  press_statement(p,a) {
    requireZone(p,'courtroom','district_court','newsroom');
    const {role,statements}=p.mineral;
    if(!role||a.role!==role||!pressOptions(role).includes(a.quote))throw new Error('Check your file and role.');
    if(statements[role])return {repeat:true,loss:0,quote:statements[role]};
    statements[role]=a.quote;
    const loss=['decline','schedule'].includes(a.quote)?0:infraction(p,'Press · Order 7',PRESS_COST);
    return {loss,quote:a.quote};
  },
};
