import { CUSTODY_POS } from './world/east.js';
import { damagePlayer, healPlayer, playerMaxEthics } from './state.js';
import { advanceDay, newDay, DAY_MS, LATE_COST, firmSol, MINUTE_MS, nightAt } from './day.js';
import { bonuses } from './data/upgrades.js';
import { hasBoard } from './data/collectibles.js';
import { COSMETICS } from './data/apprenticeship.js';
import { pendingAttempt } from './apprenticeship.js';

export const ROD_COST = 75;
export const FISH = {
  mud:['Three-Eyed Mudskipper','Its third eye always watches the clock.',14,22],
  glass:['Glassfin','A transparent body with a tiny revolving moon inside.',20,35],
  jaw:['Gaveljaw','Its lower jaw clicks twice before it disappears.',39,48],
};
export const REDACRE_PRICE = 10000;
export const CLERK_COST = 75;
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

// The account rolls once per missed night. Keep the range inclusive and
// skip the roll if the player has less than 10 gold.
export const GOLD_LOSS_CHANCE=1/3;
function passOut(p,rng){
  const loss=infraction(p,'Passed out',LATE_COST);
  const max=Math.min(200,Math.floor(p.gold));
  const goldLoss=max>=10 && rng()<GOLD_LOSS_CHANCE ? 10+Math.floor(rng()*(max-9)) : 0;
  if(goldLoss){
    p.gold-=goldLoss;
    p.incidents.at(-1).goldLoss=goldLoss;
  }
  return {loss,goldLoss};
}

function clearLayers(p){
  p.apprenticeship.equipped=p.apprenticeship.equipped.filter(id=>!COSMETICS.some(c=>c.id===id&&(c.look?.formal||c.look?.tie)));
}
function firmCheckpoint(p,a,ctx) {
  if(p.runId!==a.runId||p.runStatus==='ended')return {stale:true};
  const w=ctx.world,s=firmSol(w,ctx.now),sleep=a.type==='sleep';
  if(sleep){requireZone(p,'apartment');if(w.guest)throw new Error('Rest at your own apartment.');}
  const first=w.first&&p.firmEpoch!==w.epoch;
  p.firmEpoch=w.epoch;
  p.clock={day:s.day,minute:s.minute,remainder:s.elapsed%MINUTE_MS,at:ctx.now};
  const {dawn:due,cutoff}=nightAt(w,ctx.now);
  let late=false,loss=0,goldLoss=0,healed=0;
  if(cutoff<w.joinedAt && due>=w.epoch)p.checkedDawn=due;
  if(cutoff>=w.joinedAt && p.checkedDawn!==due){
    p.checkedDawn=due;
    if(p.restedDawn!==due){late=true;({loss,goldLoss}=passOut(p,ctx.rng));}
  }
  if(first||late){
    p.atMansion=false;
    p.zone=p.runStatus==='ended'?'jail':'apartment';
    if(!p.visited.includes(p.zone))p.visited.push(p.zone);
    p.pos=p.zone==='jail'?{...CUSTODY_POS}:{x:4,y:7};
    if(late&&p.deposition&&!p.deposition.done){
      const s=p.deposition;
      if(s.deadline)s.remaining=Math.max(0,s.deadline-cutoff);
      s.paused=true;s.deadline=0;
    }
    p.docReviewStartedAt=0;p.fishing.cast=null;
  }
  if(sleep&&!late&&s.elapsed<DAY_MS&&p.restedDawn!==s.dawn){
    p.restedDawn=s.dawn;
    const b=bonuses(p.upgrades),before=p.ethics;
    if(p.ethics<playerMaxEthics(p)&&(!p.lastRestAt||ctx.now-p.lastRestAt>=b.restCooldownMs)){
      healPlayer(p,b.restHeal);p.lastRestAt=ctx.now;healed=p.ethics-before;
    }
  }
  // A sleeping browser can receive the result of the room alarm later.
  if(!ctx.background&&p.nightNotice){
    if(!late && p.nightNotice.epoch===w.epoch){late=true;loss=p.nightNotice.loss;goldLoss=p.nightNotice.goldLoss||0;}
    delete p.nightNotice;
  }
  return {late,loss,goldLoss,first,healed,rested:p.restedDawn===s.dawn};
}
function checkpoint(p,a,ctx) {
  if(ctx.online&&ctx.world)return firmCheckpoint(p,a,ctx);
  const sleep = a.type==='sleep';
  if (p.runId!==a.runId || p.clock.day!==a.day || p.runStatus==='ended') return {stale:true};
  if (sleep) requireZone(p,'apartment');
  const ms = advanceDay(p.clock,a.elapsed,ctx.now,ctx.online);
  const late = ms>=DAY_MS;
  if (!late && !sleep) return {ms};
  if (sleep && a.elapsed>=DAY_MS && !late) throw new Error('Waiting for the firm clock.');
  const {loss,goldLoss}=late?passOut(p,ctx.rng):{loss:0,goldLoss:0};
  const b=bonuses(p.upgrades), before=p.ethics;
  if (!late && p.ethics<playerMaxEthics(p) && (!p.lastRestAt || ctx.now-p.lastRestAt>=b.restCooldownMs)) {
    healPlayer(p,b.restHeal);
    p.lastRestAt=ctx.now;
  }
  if (p.runStatus!=='ended') {
    p.clock=newDay(p.clock.day+1,ctx.now);
    p.atMansion=false;
    p.zone='apartment'; p.pos={x:4,y:7};
    p.docReviewStartedAt=0; p.fishing.cast=null;
  }
  return {transition:true,late,loss,goldLoss,healed:p.ethics-before};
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
    requireZone(p,'apartment','tailor','depot');
    const suit = Number.isInteger(a.index) && p.outfits[a.index];
    if (!suit) throw new Error('That suit is not in your wardrobe.');
    Object.assign(p,suit);
    clearLayers(p);
    return {cost:0};
  },
  buy_redacre(p) {
    requireZone(p,'street');
    if(p.redacreDay!=null)return {cost:0,day:p.redacreDay};
    if(pendingAttempt(p))throw new Error('Wait for your partner’s reply.');
    if(!Number.isFinite(p.gold)||p.gold<REDACRE_PRICE)throw new Error('Redacre costs 10,000 gold.');
    p.gold-=REDACRE_PRICE;
    p.redacreDay=p.clock.day;
    return {cost:REDACRE_PRICE,day:p.redacreDay};
  },
  insist_clerk(p) {
    requireZone(p,'prosecutor');
    return {loss:infraction(p,'Pressed the DA’s clerk for confidential case details',CLERK_COST)};
  },
  buy_board(p) {
    requireZone(p,'depot');
    if(p.board)return {cost:0};
    if(pendingAttempt(p))throw new Error('Wait for your partner’s reply.');
    if(p.gold<2500)throw new Error('A hoverboard costs 2,500 gold.');
    p.gold-=2500;p.board=p.riding=true;
    return {cost:2500};
  },
  ride_board(p,a) {
    requireZone(p,'street');
    if(!hasBoard(p))throw new Error('Visit the Shipping Depot to buy a hoverboard.');
    p.riding=a.ride===true;
    return {riding:p.riding};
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
    if(c.hookedAt)throw new Error('Already hooked.');
    const elapsed=ctx.now-c.at;
    if(elapsed<c.bite || elapsed>c.bite+c.windowMs+(ctx.online?450:0)){
      p.fishing.cast=null;return {caught:false,early:elapsed<c.bite};
    }
    c.hookedAt=ctx.now;
    return {hooked:true};
  },
  land_fish(p,a,ctx){
    requireZone(p,'street');
    const c=p.fishing.cast;
    if(!c?.hookedAt||c.id!==a.id)throw new Error('Hook a fish first.');
    const elapsed=ctx.now-c.hookedAt;
    if(!Array.isArray(a.toggles)||a.toggles.length>100||
       a.toggles.some((t,i)=>!Number.isInteger(t)||t<0||t>elapsed+100||i&&t<a.toggles[i-1]))
      throw new Error('Invalid reel timing.');
    const result=reelState(elapsed,a.toggles,c.windowMs===4200);
    p.fishing.cast=null;
    if(!result.landed)return {caught:false,snapped:result.snapped};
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
    if(!role || (a.subject!=='witness' && !(role==='defense'&&a.subject==='client')) || ![0,1,2].includes(a.question))throw new Error('Check the selected file and interview subject.');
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

// Replay a short hold/release trace on both client and server. A hooked fish
// surges once per cycle. Continuing to pull during the surge snaps the line.
export function reelState(elapsed,toggles,assist){
  let tension=.15,progress=0,press=0,surge=false;
  for(let t=0;t<Math.min(elapsed,12000);t+=20){
    while(press<toggles.length&&toggles[press]<=t)press++;
    surge=(t%2300)>1460;
    const pulling=assist?!surge:press%2===1;
    tension=Math.max(0,tension+(pulling?surge?.021:.004:-.017));
    progress=Math.max(0,progress+(pulling&&!surge?.008:surge?-.001:0));
    if(tension>=1)return {snapped:true,tension:1,progress,surge};
    if(progress>=1)return {landed:true,tension,progress:1,surge};
  }
  return {tension,progress,surge,escaped:elapsed>=12000};
}
