// LawScape — main game module. Boots the title flow, runs the world loop
// (click-to-walk, OSRS style), and owns every interaction: the BarMail
// ethics minigame, document review, shops, rest, rule research, travel, and
// disbarment.

import { connectSpeakers, showSpeech, clearSpeech, positionSpeech, speakerFrame, dismissSpeech, voiceGreeting } from './ui/speech.js';
import { createDistrictTrial } from './ui/district-trial.js';
import { neighbors, jurors } from './data/jury-pool.js';
import { createKidsCourt } from './ui/kids-court.js';
import { openCaseLaw } from './ui/case-law.js';
import { openNpcLessons } from './ui/npc-lessons.js';
import { cleanButlerName, DEFAULT_BUTLER_NAME } from './data/pets.js';
import { state, save, load, hasSave, reset, hasUpgrade, maxEthics, readLocalSeed, setHomeView, visitingHome, homeHas, homePet, homeFish, homeDiploma, homeSpeakerTrack, inMansion } from './state.js';
import { renderWishes } from './ui/collectibles.js';
import { domeActivities } from './ui/dome.js';
import { personalDay } from './ui/day.js';
import { now } from './clock.js';
import { prefs, setPref, ZOOM_MIN, ZOOM_MAX } from './prefs.js';
import { unlockAudio, setMusicZone, setMusicPaused, setRecordingActive, applyAudioPrefs, audioScene, stopJusticeGreeting, sfx } from './audio/music.js';
import { showMusicDevice, headphoneSettings } from './ui/soundtrack.js';
import { narrate, endNarration, hush, voicesAvailable, primeSpeech, speechStatus, clearSpeechError } from './audio/voice.js';
import { createDepositionAudio } from './audio/deposition.js';
import { dispatch, recordStudy, configureProgress, flushStudy, adoptAccountState } from './progress.js';
import { tipPool, docReviewActive } from './economy.js';
import { nameOptions } from './data/lawyer-names.js';
import { apiFetch, serverPossible, detectServer, fetchSession, goToLogin, createAccountTransport, createPresenceClient, fetchBoard } from './online/client.js';
import { newRoom, applyRoomMessage, playersInZone, deskOccupant } from './online/room.js';
import { upperFloor, COMMITTEE_DATE } from './data/legalquants.js';
import { deriveStatus, assignedDesk, deskSeats, sanitizeDeskLabel, FLOORS, UNITS, floorOfUnit, hallwayForHome, unitLabel, unitsOnFloor, LIMITS } from './online/protocol.js';
import { LESSON,coldCall,discuss,CLASS_TURN_MS } from './classroom.js';
import { mountChat, showChat, chatLine, chatNotice, chatReward, chatFocused, focusChat } from './ui/chat.js';
import { setOnlineStatus, hideOnlineStatus, renderRoster, dockRoster } from './ui/online.js';
import { CAMPUS, DISTRICTS, travelImage, directions } from './data/campus.js';
import { texture } from './engine/habitat.js';
import { facadeAt } from './world/facades.js';
import { warmRoom, prepareRoom, wakeAtSunrise } from './engine/interiors.js';
import { insideHoursWall } from './world/hours-wall.js';
import { hallTarget } from './world/reading-hall.js';
import { openDarts } from './ui/darts.js';
import { openCampus } from './ui/campus.js';
import { showBench } from './ui/bench.js';
import { spokenJusticeReply } from './data/justice-sources.js';
import { openJusticeChat, clearJusticeDrafts } from './ui/justice-chat.js';
import { openDebate } from './ui/agent-debate.js';
import { oralArgument } from './ui/oral-argument.js';
import { openArgumentDesk } from './ui/argument.js';
import { openRehearsal } from './ui/rehearsal.js';
import { openLiveMoot } from './ui/live-moot.js';
import { GALLERY_SEATS } from './data/gallery.js';
import { openArgumentRequests } from './ui/argument-requests.js';
import { openWidgetPreview } from './ui/widget.js';
import { showPaintings } from './ui/paintings.js';
import { PAINTINGS, PAINTING_PRICE } from './data/paintings.js';
import { aislePath } from './world/lq-lobby.js';
import { CUSTODY_POS } from './world/east.js';
import { entrance, itinerary } from './ui/route.js';
import { mountTravelMap } from './ui/travel-map.js';
import { createTutorial } from './ui/tutorial.js';
import { ZONES, MANSION, VILLA_POOL, tileBlocked } from './world/zones.js';
import { PROPS, warmBusts } from './world/props.js';
import { inspectCrop } from './ui/crops.js';
import { PAL } from './engine/palette.js';
import { gridToScreen } from './engine/iso.js';
import { WorldRenderer } from './engine/renderer.js';
import { findPath, adjacentTile } from './engine/pathfind.js';
import { Actor } from './entities/actor.js';
import { createTraffic, createArrival } from './entities/vehicles.js';
import { cafeWait, cafeReminder } from './dome-life.js';
import { CAREERS } from './data/careers.js';
import { CAFE_MENU, DINING_SEATS, diningStage, diningAction, waiterAt } from './steakhouse.js';
import { updateHUD, setZoneName, toast, hoverLabel, drawMinimap } from './ui/hud.js';
import { tourDataCenter, updateGuide } from './ui/data-tour.js';
import { showDialogue, hideDialogue, dialogueOpen } from './ui/dialogue.js';
import { createApprenticeshipUI, escapeHtml } from './ui/apprenticeship.js';
import { pendingAttempt, taskAttempts, capstoneReady } from './apprenticeship.js';
import { WRITING_TASKS, CAPSTONE, COSMETICS } from './data/apprenticeship.js';
import { PET_COST, PET_KINDS, DEFAULT_PET_NAME } from './data/pets.js';
import { ALL_MAIL_SCENARIOS, canAccessBarMail, canWorkBarMail, practiceInbox, inMpreIntro, billableMessageOpen } from './data/mail.js';
import { missedScenarios, buildStudyList } from './study-list.js';
import { BAR_DRINKS, movementMultiplier, archiveDisbarredRun, readBillableBoard, readStackBoard, recordStackBoard } from './lounge.js';
import { appearanceLook, normalizeAppearance, randomAppearance, randomGender } from './data/appearance.js';
import { mountAppearanceEditor } from './ui/appearance.js';
import { mountTailor } from './ui/tailor.js';
import { mountBarber } from './ui/barber.js';
import { mountArcade } from './ui/arcade.js';
import { mountPaperStack } from './ui/paperstack.js';
import { mountZenGarden } from './ui/zengarden.js';
import { onScreen, showScreen } from './world/exhibits.js';
import { createDepositionScene } from './ui/deposition.js';
import { mountOpsConsole } from './ui/opsconsole.js';
import { speechMs } from './deposition-scene.js';
import { depositionRoles, depositionFile } from './deposition.js';
import { buildDepositionLedger, ledgerSummary,ledgerRuns,reviewGroups } from './deposition-ledger.js';
import { openJusticeLibrary } from './ui/justice-library.js';
import { CHIEF_SOURCES } from './data/chief-sources.js';
import { COURT_SEATING, CHIEF_JUSTICES } from './data/court.js';
import { COURT_HOURS, COURT_LABELS, MARS_JUSTICES, DISTRICT_VISITORS, chambersGroup, chamberVisitors, visitingRobots, visitorStops, justiceZone } from './data/mars-court.js';
import { createCourt } from './world/court.js';
import { createDelivery, filterInbox } from './ui/inbox.js';
import { viewMinute, clockText } from './day.js';
import { OBJECTIONS, DEPOSITION_RULES } from './data/deposition.js';
import { showLQGlobe } from './ui/lq-globe.js';
import { DC_TECH_LINES } from './data/datacenter.js';
import { SHANNONS_PLAQUE } from './data/sidebar.js';
import { hasBoard, rideSpeed } from './data/collectibles.js';
import { chatWrits } from './writs.js';
import { FISH, ROD_COST, CLERK_COST, REDACRE_PRICE } from './dome-life.js';
import { OFFICE_UPGRADES, APARTMENT_UPGRADES, TAILOR_FURNITURE, HEADPHONES } from './data/upgrades.js';
import { RULE_LIBRARY } from './data/rules.js';
import { caseRules } from './data/collections.js';
import { STUDY_CASES } from './data/study-cases.js';
import { PRACTICE_PACKS, practicePack, packSummary, packIdForSourceType } from './data/practice-packs.js';
import { CANADA_PACK } from './data/canada.js';
import { canadaProgress } from './canada.js';
import { renderCanadaEmail } from './ui/canada.js';
import {
  APARTMENT_FOOD_COST,
  DOC_REVIEW_CYCLE_MS,
  DOC_REVIEW_REWARD,
  LINDA_TIP_COST,
  RILEY_HINT_COST,
  WHISKEY_ETHICS_DAMAGE,
  MONEYBAGS_SAFE_GOLD,
  MONEYBAGS_ETHICS_DAMAGE,
  LAWYER_ASSISTANCE_PHONE,
  LAWYER_ASSISTANCE_URL,
  formatBillableTime,
  rileyHintEligible,
  ETHICS_TIPS,
} from './data/work.js';
import {
  GAME_VERSION,
  HR_CATEGORIES,
  findHrCategory,
  hrIssueUrl,
  hrReportText,
} from './data/feedback.js';

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// World state
// ---------------------------------------------------------------------------
const canvas = $('world');
const renderer = new WorldRenderer(canvas);
renderer.setZoom(prefs.zoom);

let zone = null;
let player = null;
let npcs = [];
let court = null;
let visitingGroup = -1;
let refreshBench = null;
let justiceChat = null;
let traffic = null;       // driverless cars, on zones that have a road
let arrival = null;       // new attorney's ride, before normal input and presence
let hover = null;         // { tiles, label, run } — current mouse target
let clickFx = null;       // { x, y, at } — OSRS yellow X on click
let inGame = false;
let closeArgument = null;
let liveMoot = null;
let attending = false;
const docReview = { active: false, settling: false };
const PLAYER_BASE_SPEED = 4;
let watchReturnPos = null;
let visitorChair = null;
let claimedDesk = null;   // deskId while seated at an Associates' Floor desk
let localDinner = null;
let diningStageShown = '';
let leavingBooth = false;
let zoneInst = 0;         // which copy of the zone: hallway floor (1-5) or apartment unit (1-10); 0 elsewhere
let visiting = null;      // { unit, host } while a guest in another attorney's apartment
const bubbles = new Map(); // speaker key -> { text, until, actor? }
let online = null;        // { client, room, remotes: Map<pid, {actor, record}>, status } while playing online
let serverFeatures = null; // the Worker's /health document while this page is served by it
let creatorMode = 'solo'; // which account the attorney creator will write to
let lastStatusAt = 0;

// Progress actions resolve through the shared reducer (solo) or the account
// service (online). Errors carry the player-facing message.
function act(action, options) {
  return dispatch(action, options).then((envelope) => {
    updateHUD();
    if (['set_practice_pack','answer_scenario','reset_seen'].includes(action.type)) refreshMailBadge();
    return envelope;
  }, (error) => { toast(error.message); throw error; });
}

const desk = createApprenticeshipUI({
  guideTo,
  beforeOpen: () => { activities.cleanup();closeEmail(); $('panel').classList.add('hidden'); hideDialogue(); stopDocumentReview(false); player?.stop(); },
  onChange: () => { if (player) player.look = playerLook(); updateHUD(); sendLook(); if (mailMode === 'inbox' && !$('email').classList.contains('hidden')) renderInbox(); },
  onSources: () => readingRoom('us_atlas'),
  onPractice: (pack) => {
    if (!inGame) return;
    act({ type: 'set_practice_pack', id: pack }).then(() => {
      if (!mailWork()) { if (online) { toast(DESK_ONLY); return; } return travelTo('office',null,openEmail); }
      openEmail(pack === 'canada' ? 'all' : 'practice');
    }).catch(() => {});
  },
  onWriting: (id) => openEmail('writing', id),
  onWritingExit: (next,id) => { closeEmail(); desk.open(next,id); },
  notify: toast,
});

// BarMail access. Online, the inbox opens at a claimed Associates' Floor desk;
// the Work Phone shows it read-only everywhere else.
const mailAccess = () => canAccessBarMail(state, !!claimedDesk, !!online);
const mailWork = () => canWorkBarMail(state, !!claimedDesk, !!online);
const DESK_ONLY = 'Online, that needs a desk. Claim one on the Associates’ Floor and open BarMail there.';

function playerLook() {
  return appearanceLook(state, state.apprenticeship.equipped);
}

// Online presence hooks: solo play ignores them.
function onlineSitRequest(deskId, label = '') {
  if (!online || !online.client.connected) return false;
  online.client.sendSit(deskId, label);
  toast('Claiming the desk…');
  return true;
}
function onlineStandRequest() { online?.client.sendStand(); }

function currentZone() {
  return state.zone==='apartment' && inMansion() ? (state.poolRoom ? VILLA_POOL : MANSION) : ZONES[state.zone] || ZONES.office;
}

function welcomeGuest() {
  const sign = zone.props.find(prop=>prop.type==='neon');
  if(sign) sign.welcomeUntil=performance.now()/1000+6;
  if(homeHas('butler')) bubbles.set('npc:butler',{text:'Welcome, Counselor. Make yourself at home.',until:performance.now()+5600});
}

function isWalkable(x, y) {
  if (x < 0 || y < 0 || x >= zone.w || y >= zone.h) return false;
  if (tileBlocked(zone.tile(x, y))) return false;
  if (zone.walls && (x === 0 || y === 0)) return false;
  for (const prop of zone.props) {
    if (prop.visible && !prop.visible()) continue;
    const def = PROPS[prop.type];
    if (!def || !def.solid) continue;
    if (x >= prop.x && x < prop.x + def.w && y >= prop.y && y < prop.y + def.h) return false;
  }
  return true;
}

connectSpeakers(name=>{
  if(typeof name!=='string'||!name||!zone||zone.id==='conference_room')return;
  const target=npcs.find(n=>n.def.name===name||
    (name==='Professor Jev'&&n.def.id==='claus')||
    (name.startsWith('Linda ')&&n.def.id==='linda')||
    (n.def.talk==='pet'&&typeof n.def.name==='function'&&name.startsWith(homePet()?.name+' ')));
  return target?.actor;
});
function greeting(intrusion=false){
  const prefix=zone.id;
  const say=(id,text,delay=0)=>{
    const person=npcs.find(n=>n.def.id===id);
    if(!person)return;
    const speak=()=>{
      if(inGame&&zone?.id===prefix&&npcs.includes(person)&&!dialogueOpen())
        showSpeech('arrival',person.actor,person.def.name,text,4800);
    };
    if(delay)setTimeout(speak,delay);else speak();
  };
  if(prefix==='steakhouse'){
    const line=cafeMessage()||'Welcome to the Mothership Cafe. Take any open seat.';
    say('grill_waiter',line);narrate(line,'cafe');
  }
  if(prefix==='depot')say('benson_defend','Rover to Greenhouse Pod leaves in ten!');
  if(prefix==='datacenter')say('mara_calder','I’m Mara, the supervisor. Want to see how a question travels through these racks?');
  if(prefix==='attorneys_lobby')say('da_secretary','Hey, are you here for the files for Mr. Moneybags’ case?');
  if(intrusion){
    say('prosecutor_clerk','I believe we could indict Mr. Moneybags for fraud!');
    say('preet_bharara','What are you doing here?',3000);
  }
}
const districtTrial=createDistrictTrial(openPanel,()=>$('panel-close').click(),{
  client:()=>online?.client,zone:()=>zone?.id,toast,remember,refreshStations:()=>refreshStations(true),
  liveChief:()=>!!(online?.client?.connected && serverFeatures?.justices),
});
const kidsCourt=createKidsCourt(openPanel,()=>$('panel-close').click(),{
  toast,busy:()=>districtTrial.active,
});
// One bench and one witness box, shared by the trial and the demo.
const courtScene={get judge(){return (kidsCourt.visible?kidsCourt:districtTrial).judge;},
  get witness(){return (kidsCourt.visible?kidsCourt:districtTrial).witness;},atTable:()=>null};
let spectator=null;
function buildNpcs(refreshVisitors=false) {
  if(zone.id==='district_court') {
    for(const prop of zone.props) {
      if(prop.party || prop.type==='districtbench' || prop.type==='districtwitnessbox') prop.trial=courtScene;
    }
  }
  const table=state.deposition||spectator?.table;
  if(zone.id==='conference_room')zone.props.find(p=>p.type==='exhibits').session=()=>state.deposition||spectator?.table;
  if (!refreshVisitors) traffic = createTraffic(zone, now());
  if(!refreshVisitors && zone.id==='street'){
    const hall=()=>{if(zone?.id==='street'){warmRoom('great_hall');warmBusts(ZONES.great_hall);}};
    if(window.requestIdleCallback)window.requestIdleCallback(hall,{timeout:1000});else setTimeout(hall,200);
  }
  if(!refreshVisitors && zone.id!=='street'){
    const here=zone;
    const next=()=>{if(zone===here)for(const door of here.portals)warmRoom(door.to);};
    if(window.requestIdleCallback)window.requestIdleCallback(next,{timeout:1500});else setTimeout(next,300);
  }
  for (const board of zone.props.filter((prop) => prop.interact?.action === 'high_scores')) board.entries = board.board === 'depo' ? depoBoardEntries() : boardEntries();
  const empty=zone.id==='conference_room'&&(!table||table.done&&!table.awaitingExit);
  const minute=inGame ? viewMinute() : state.clock.minute;
  visitingGroup=chambersGroup(minute);
  const occupants=zone.id==='supreme_chambers'?chamberVisitors(minute):[...(zone.npcs||[]),...visitingRobots(zone.id,minute)];
  const onDuty=districtTrial.onDuty;
  occupants.push(...neighbors(zone.id,minute,onDuty));
  const available=zone.id==='judges_chambers'?occupants.filter(d=>d.justiceId!==districtTrial.reserved):occupants;
  npcs = (empty?[]:available || []).map((def) => {
    // Keep residents in place when a pair of visiting Justices changes.
    const resident=refreshVisitors && npcs.find(n=>n.def===def);
    if (resident) return resident;
    if(zone.id==='conference_room'&&!state.deposition&&def.id!=='depo_reporter'){
      const role=depositionRoles(table)[def.id==='depo_witness'?'witness':'counsel'];
      def={...def,look:role.look,name:role.name};
    }
    if(onDuty.some(num=>jurors.get(num).id===def.id)){
      // Keep the desk service available while its regular occupant is away.
      def={...def,name:'Relief staff · '+def.name+' on jury duty',look:{robotButler:true},relief:true};
    }
    const actor = new Actor(def.x, def.y, typeof def.look === 'function' ? def.look() : def.look, { npc: def, speed: def.speed || 3 });
    if (def.seated) actor.activity = 'sitting';
    if (def.facing) actor.facing = def.facing;
    return { def, actor, wander: def.wander ? { nextAt: 0 } : null, routine: def.routine ? { phase: 'seated', nextAt: now() + def.routine.firstAfterMs } : null };
  });
  if (zone.id === 'courtroom') {
    court ??= createCourt(zone, isWalkable, minute, renderer.reducedMotion?.matches);
    court.bench.getCourt = () => renderer.trialFrame?null:court;
    npcs.push(...court.members);
  } else if (court) {
    delete court.bench.getCourt;
    court = null;
  }
}

// The clerks and apartment pet stroll to a random free tile every few seconds.
// A routine NPC (Linda and her treadmill) leaves her chair on a timer, walks
// to a spot, stays busy there for a while, then walks back and sits down.
function updateRoutine(npc, dt, t) {
  const { routine, actor, def } = npc, plan = def.routine;
  actor.update(dt);
  if (routine.phase === 'seated' && t >= routine.nextAt) {
    const path = findPath(isWalkable, zone.w, zone.h, def.x, def.y, plan.via.x, plan.via.y);
    if (!path || !path.length) { routine.nextAt = t + 10000; return; }
    actor.activity = null;
    routine.phase = 'going';
    actor.setPath(path, () => {
      actor.x = plan.spot.x; actor.y = plan.spot.y; actor.activity = plan.activity; actor.facing = 1;
      routine.phase = 'busy'; routine.nextAt = now() + plan.forMs;
    });
  } else if (routine.phase === 'busy' && t >= routine.nextAt) {
    const path = findPath(isWalkable, zone.w, zone.h, plan.via.x, plan.via.y, plan.back.x, plan.back.y);
    actor.activity = null; actor.x = plan.via.x; actor.y = plan.via.y;
    routine.phase = 'returning';
    const sit = () => { actor.x = def.x; actor.y = def.y; actor.activity = 'sitting'; routine.phase = 'seated'; routine.nextAt = now() + plan.everyMs; };
    if (path && path.length) actor.setPath(path, sit); else sit();
  }
}

function boardEntries() { return online ? online.board || [] : readBillableBoard(); }
// The deposition board: the firm's table online, your own totals in solo play.
function localDepoEntry() {
  const stats = state.depoStats || {};
  const calls = stats.calls || 0, points = (stats.caught || 0) + (stats.asked || 0);
  if (!calls && !points) return [];
  return [{ name: state.name, points, caught: stats.caught || 0, calls, runs: stats.runs || 0, accuracy: calls ? Math.round(((stats.caught + stats.passed) / calls) * 100) : 0, you: true }];
}
function depoBoardEntries() { return online ? online.depo || [] : localDepoEntry(); }

let nextConversation=0, chatTurn=0;
const smallTalk=[
  ['Who has the right of way in a dust storm?','Check the beacon log. The rover may have been on emergency duty.'],
  ['Can a drone sign for a parcel?','Only if the consignee delegated that job. Who held the key?'],
  ['Which clock controls a filing from Earth?','The clerk’s sol. I’d save the relay timestamp too.'],
];
function recessChat(t){
  if(overlayOpen()||dialogueOpen()||player.walking){dismissSpeech('smalltalk');nextConversation=t+3200;chatTurn-=chatTurn%2;return;}
  if(t<nextConversation)return;
  const pair=npcs.filter(n=>n.def.roaming);
  if(pair.length!==2||pair.some(n=>n.wander.waiting)){nextConversation=t+1000;return;}
  const side=chatTurn%2, who=pair[side];
  showSpeech('smalltalk',who.actor,who.def.name,smallTalk[Math.floor(chatTurn/2)%smallTalk.length][side],3900);
  nextConversation=t+(side?45000:4100);chatTurn++;
}
function updateNpcs(dt) {
  const t = now();
  if((zone.id==='supreme_chambers'||visitorStops.includes(zone.id)) && visitingGroup!==chambersGroup(viewMinute())){
    if(justiceChat && !justiceChat.historical)$('panel-close').click();
    dismissSpeech('smalltalk');
    buildNpcs(true);
    if(zone.id!=='great_hall')syncRoomAudio();
    refreshStations(true);
    if(zone.id==='supreme_chambers')toast(visitingGroup<0?'The justices have returned to court.':'Recess. The justices are in chambers.');
  }
  if (court && zone.id === 'courtroom') {
    const talking = !!justiceChat || (dialogueOpen() && !!$('dialogue').dataset.justice);
    if (!talking && bubbles.delete('bench')) hush();
    const previous = court.phase, gathered = court.gathered, speaker = talking && court.held;
    court.update(dt, viewMinute(), player, talking);
    if (speaker && !court.canTalk(speaker)) {
      if (justiceChat) $('panel-close').click();
      if ($('dialogue').dataset.justice) hideDialogue();
      if (court.phase === 'recess') toast(speaker.def.name+' stepped out. Check Meet the justices for the new location.');
    }
    if (previous !== court.phase || gathered !== court.gathered) courtChanged();
    if (refreshBench) refreshBench();
    justiceChat?.refresh();
  }
  if(visitorStops[visitingGroup]===zone.id)recessChat(t);
  if (zone.id === 'steakhouse') updateDiningRoom(t);
  for (const npc of npcs) {
    if(npc.def.id==='mara_calder'){updateGuide(npc,dt,player,zone,isWalkable);continue;}
    if(npc.arrivalAt){
      if(t>=npc.arrivalAt){
        if(npc.departing)npc.actor.activity=null;
        npc.actor.update(dt);
      }
      continue;
    }
    if (npc.def.route && (renderer.reducedMotion?.matches || dialogueOpen() || overlayOpen())) continue;
    if (npc.routine) { updateRoutine(npc, dt, t); continue; }
    if (!npc.wander || (npc.def.visible && !npc.def.visible())) continue;
    npc.actor.update(dt);
    if (npc.wander.waiting) {
      npc.wander.waiting = player.walking || dialogueOpen();
      npc.wander.nextAt = t + 1200;
    }
    if (npc.actor.walking || t < npc.wander.nextAt) continue;
    if (npc.def.route) {
      const i = npc.wander.stop || 0;
      const [x,y] = npc.def.route[i];
      npc.wander.stop = (i + 1) % npc.def.route.length;
      npc.wander.nextAt = t + 950;
      if(npc.def.justiceId && (npcs.some(other=>other!==npc&&other.actor.tileX===x&&other.actor.tileY===y)||
        [...(online?.remotes.values()||[])].some(other=>other.record.zone===state.zone &&
          (other.record.inst||0)===zoneInst && other.actor?.tileX===x && other.actor.tileY===y)))continue;
      if (x !== player.tileX || y !== player.tileY) {
        const path = findPath(isWalkable, zone.w, zone.h, npc.actor.tileX, npc.actor.tileY, x, y);
        if (path?.length) npc.actor.setPath(path);
      }
      continue;
    }
    for (let tries = 0; tries < 20; tries++) {
      const x = 1 + Math.floor(Math.random() * Math.max(1, zone.w - 2)), y = 1 + Math.floor(Math.random() * Math.max(1, zone.h - 2));
      if (!isWalkable(x, y) || (x === player.tileX && y === player.tileY) || zone.portals.some((portal) => portal.x === x && portal.y === y)) continue;
      if(npcs.some(other=>other.actor.tileX===x&&other.actor.tileY===y))continue;
      const path = findPath(isWalkable, zone.w, zone.h, npc.actor.tileX, npc.actor.tileY, x, y);
      if (path && path.length) { npc.actor.setPath(path); break; }
    }
    npc.wander.nextAt = t + 2000 + Math.random() * 2000;
  }
}

// Solo play has one tenant, in unit 1A. Online, the room service assigns a
// unit the first time an attorney signs in.
function myUnit() { return online ? online.room.me?.unit || 0 : 1; }

function instanceFor(id, inst) {
  if (id === 'apartment') return inst || myUnit() || online?.room.me?.suite || 0;
  if (id === 'hallway') return inst || floorOfUnit(myUnit() || 1);
  return 0;
}

// Name plates and hover text on the two doors of the current hallway floor.
function refreshHallway() {
  if (zone?.id !== 'hallway') return;
  const units = unitsOnFloor(zoneInst), mine = myUnit();
  for (const door of zone.props.filter((prop) => prop.type === 'aptdoor')) {
    const unit = units[door.side];
    const tenant = online ? online.room.units[unit] || '' : unit === 1 ? state.name : '';
    door.unit = unit; door.mine = unit === mine;
    door.plate = `${unitLabel(unit)}|${unit === mine ? state.name : tenant}`;
    door.hover = unit === mine ? `Apartment ${unitLabel(unit)} — Your Apartment` : tenant ? `Apartment ${unitLabel(unit)} — Ring ${tenant}’s Bell` : `Apartment ${unitLabel(unit)} — Vacant`;
  }
}

function zoneTitle() {
  if (zone.mansion) return visiting ? zone.name+' · Guest of '+visiting.host : zone.name;
  if (zone.id === 'hallway') return `The Tudor — Floor ${zoneInst}`;
  if (zone.id === 'apartment' && zoneInst>UNITS) return 'Your Apartment · Private suite';
  if (zone.id === 'apartment') return visiting ? `${visiting.host}’s Apartment · ${unitLabel(zoneInst)}` : `Your Apartment · ${unitLabel(zoneInst)}`;
  return zone.name;
}

function travelTo(id,pos=null,after) {
  if(upperFloor(id))return toast(directions(id));
  if(!state.visited.includes(id)){
    showDialogue({name:'🔒 '+CAMPUS[id][1],text:directions(id),choices:[{label:'Got it'}]});
    return;
  }
  return enterZone(id,pos,0,after);
}
let entering=false,visitNumber=0;
function coverTrip(){
  const timer=setTimeout(()=>$('game').classList.add('changing-room'),100);
  return ()=>{clearTimeout(timer);$('game').classList.remove('changing-room');};
}
async function enterZone(id, pos = null, inst = 0, after, {mansion=false, villaRoom, hearing=false, teleport=false, enterMeeting=false} = {}) {
  if(entering)return;
  const intrusion=id==='prosecutor'&&state.zone!=='prosecutor';
  if(intrusion&&!enterMeeting){
    dismissSpeech('arrival');
    player.stop();
    return showDialogue({name:'District Attorney’s office',text:'The DA might be in a privileged meeting. Go in anyway?'+(state.ethics<=50?' You will lose your license.':''),
      choices:[{label:'Stay outside'},{label:'Go in anyway · −50 Ethics',fn:()=>enterZone(id,pos,inst,after,{mansion,hearing,teleport,enterMeeting:true})}]});
  }
  if (justiceChat) $('panel-close').click();

  if ($('dialogue').dataset.justice || zone?.id==='datacenter') hideDialogue();
  if (zone?.id === 'steakhouse' && $('dialogue-name').textContent === DINING_SPEAKER) hideDialogue();
  if (docReview.active) stopDocumentReview(false);
  stopWatchingTV();
  const nextInst = instanceFor(id, inst);
  if(id==='apartment'&&!nextInst)return toast('Waiting for the Tudor apartment assignment.');
  // Whose furniture is on screen: a host's while visiting, otherwise your own.
  if (!(id === 'apartment' && visiting && visiting.unit === nextInst)) { visiting = null; setHomeView(null); }
  entering=true;
  const trip=++visitNumber, reveal=coverTrip(), ready=prepareRoom(id);
  player.stop();
  try {
    const {result,ended}=await dispatch({type:'set_zone',zone:id,guest:!!visiting,mansion,villaRoom,teleport,enterMeeting},{persist:false});
    const show=await ready;
    if(trip!==visitNumber||!inGame)return;
    show();
    if(result?.meetingLoss){
      updateHUD();
      if(ended)return gameOver('You entered a privileged meeting and lost '+result.meetingLoss+' Ethics. Your license was revoked.');
      toast('Entered a privileged meeting · −50 Ethics');
    }
    if(result?.ethicsLost){
      updateHUD();
      if(result.disbarred||ended)return gameOver(DEFAULT_GAMEOVER_TEXT+' You reported to '+ZONES[id].name+' impaired.');
      toast('Showing up impaired costs −'+result.ethicsLost+' Ethics.');
    }
  } catch(error){toast(error.message);return;}
  finally{reveal();entering=false;}
  if(zone?.id!==id){districtTrial.depart();kidsCourt.depart();}
  spectator=null;zoneInst=nextInst;
  zone = currentZone();
  const p = pos || zone.spawn;
  state.pos = { x: p.x, y: p.y };
  player.stop();
  player.x = p.x;
  player.y = p.y;
  buildNpcs();
  applyDeskOccupancy();
  refreshHallway();
  setZoneName(zoneTitle());
  refreshZoomTools();
  syncRoomAudio(true);
  if (teleport && !renderer.reducedMotion?.matches) player.sparkleAt = performance.now()/1000;
  endNarration();
  sfx(teleport ? 'chime' : 'door');
  updateQuickActions();
  if(routeGoal)guideTo(routeGoal);
  hover = null;
  hoverLabel(null);
  bubbles.clear();clearSpeech();greeting(intrusion);
  if (visiting && !villaRoom) welcomeGuest();
  if (zone.poolRoom) toast('Walk into the water to swim. Step onto the deck to get out.');
  else if (zone.mansion && !visiting && !villaRoom) toast('Beach Front Villas · Guests can ring your Tudor bell.');
  depo.cancel();
  online?.client.sendZone(id, p.x, p.y, zoneInst, hearing, zone.poolRoom);
  if (online && ['associates', 'sidebar', 'conference_room'].includes(id)) refreshFirmBoard();
  save();
  after?.();
}

// ---------------------------------------------------------------------------
// Mouse targeting
// ---------------------------------------------------------------------------
function useDoor(door) {
  if(zone.mansion && door.villaRoom)return enterZone('apartment',door.dest,zoneInst,null,{villaRoom:door.villaRoom});
  if (zone.mansion && visiting) return enterZone('hallway',null,hallwayForHome(zoneInst));
  if(door.lift)return runAction('lq_lift');
  if(!door.to)return openTravelMenu();
  return enterZone(door.to,door.dest,door.to==='hallway'?hallwayForHome(zoneInst):0);
}
function speakerTarget(npc) {
  const approach = { x:npc.actor.tileX, y:npc.actor.tileY };
  return {
    tiles: [approach], approach, speaker:npc,
    label: (npc.def.talk === 'pet' ? 'Pet ' : 'Talk to ') + npcName(npc.def),
    run: () => talkTo(npc.def),
  };
}

// Finish the current half-step and wait for the attorney to arrive and speak.
function waitForPlayer(npc) {
  if (npc?.def.talk === 'mars_justice') return court.hold(npc);
  if (npc?.def.id==='mara_calder') {
    // Hold the guide if approached while returning to reception.
    if(npc.actor.walking)npc.actor.setPath([{x:npc.actor.tileX,y:npc.actor.tileY}]);
    return;
  }
  if (!npc?.wander || npc.wander.waiting) return;
  npc.actor.setPath([{ x:npc.actor.tileX, y:npc.actor.tileY }]);
  npc.wander.waiting = true;
}

function targetAt(mx, my) {
  if (zone.id==='conference_room') {
    const screen=zone.props.find(p=>p.type==='exhibits');
    if (onScreen(renderer,screen,mx,my)) return {label:screen.interact.label,display:screen};
  }
  if(upperFloor(zone.id)){
    const down=zone.portals[0],pt=renderer.worldToScreen(down.x,down.y);
    const x=(mx-pt.x)/renderer.viewScale,y=(my-pt.y)/renderer.viewScale;
    if(y>=-6&&y<=61&&Math.abs(x+y*.66)<23)return {
      tiles:[down],label:down.label,walkOnto:true,approach:down,run:()=>useDoor(down)};
  }
  if(zone.id==='lq_lobby'){
    const origin=renderer.worldToScreen(0,0);
    const x=(mx-origin.x)/renderer.viewScale,y=(my-origin.y)/renderer.viewScale;
    if(Math.abs(x)<100 && y>=-46 && y<=204){
      const door=zone.portals.find(d=>d.to==='lq_hq');
      return {tiles:[door],label:door.label,walkOnto:true,approach:door,run:()=>useDoor(door)};
    }
    for(const prop of zone.props){
      if(prop.type!=='founder')continue;
      const dx=Math.abs(x-(prop.x-prop.y)*32);
      if(y>=-86 && y<=246 && dx<(y>155?86:62))return {
        label:prop.interact.label,walkOnto:true,approach:prop.interact.standAt,run:()=>openPlaque(prop)};
    }
  }
  const innerDoor=zone.portals.find(p=>p.station && p.y<=1);
  if(innerDoor){
    const pt=renderer.worldToScreen(innerDoor.x,.5);
    const dx=(mx-pt.x)/(renderer.viewScale*renderer.aspect),dy=(my-pt.y)/renderer.viewScale;
    const top=-105-Math.sqrt(Math.max(0,38**2-dx**2));
    if(Math.abs(dx)<=44&&dy>=dx*.5+top&&dy<=dx*.5+3){
      return {tiles:[innerDoor],label:innerDoor.label,walkOnto:true,approach:innerDoor,
        run:()=>enterZone(innerDoor.to,innerDoor.dest)};
    }
  }
  if (zone.id==='great_hall') {
    const door=zone.portals.find(p=>p.to==='courtroom');
    const pt=renderer.worldToScreen(door.x,door.y);
    const dx=(mx-pt.x)/renderer.viewScale,dy=(my-pt.y)/renderer.viewScale;
    // Project the full door, including the top panels, onto its threshold.
    if (dx>=-30 && dx<=68 && dy>=dx*.5-173 && dy<=dx*.5+14)
      return {tiles:[door],label:door.label,walkOnto:true,approach:door,run:()=>useDoor(door)};
  }
  if (zone.id === 'courtroom' && court) {
    // Test the foremost walking figures before the woodwork behind them.
    const hit = court.members.filter(m => {
      if (!court.canTalk(m)) return false;
      const s = renderer.worldToScreen(m.actor.x, m.actor.y);
      const dy = (my-s.y) / renderer.viewScale;
      return Math.abs(mx-s.x) <= 16*renderer.viewScale && dy >= -97 && dy <= 4;
    }).sort((a,b) => b.actor.x + b.actor.y - a.actor.x - a.actor.y)[0];
    if (hit) return speakerTarget(hit);
    const bench = court.bench;
    const seat = PROPS.scotusbench.seatAt(renderer, bench, mx, my);
    if (seat >= 0) {
      const justice = bench.seats[seat];
      return {
        label: justice.name, walkOnto: true,
        approach: { x: bench.x + seat, y: bench.y + PROPS.scotusbench.h },
        run: () => openBench(bench, seat),
      };
    }
  }
  if (zone.id==='associates' && insideHoursWall(renderer,mx,my)) {
    const board=zone.props.find(p=>p.type==='hourswall');
    return {tiles:null,label:board.interact.label,walkOnto:true,approach:board.interact.standAt,run:openHighScores};
  }
  const g = renderer.screenToWorld(mx, my);
  const tx = Math.round(g.gx), ty = Math.round(g.gy);

  if(zone.id==='street'){
    const door=facadeAt(renderer,doorPins,mx,my)||zone.portals.find(p=>p.x===tx&&p.y===ty);
    if(door)return {door,tiles:[door],walkOnto:true,approach:door,run:()=>useDoor(door)};
  }
  if (zone.id === 'law_library' && texture('readinghall')) {
    const action = hallTarget(g.gx,g.gy);
    const door = zone.portals[0];
    if (action === 'exit' || (tx===door.x && ty===door.y)) {
      return {tiles:[door], label:door.label, walkOnto:true, approach:door, run:()=>useDoor(door)};
    }
    const prop = action && zone.props.find(p=>p.interact?.action===action);
    if (prop) return {tiles:null, label:prop.interact.label, walkOnto:true, approach:prop.interact.standAt,
      run:()=>runAction(action,prop)};
    return isWalkable(tx,ty) ? {tiles:null, label:null, walkOnto:true, approach:{x:tx,y:ty}, run:null} : null;
  }
  if (zone.id === 'sidebar') {
    const prop=zone.props.find(p=>p.type==='dartboard');
    const center=renderer.worldToScreen(prop.x,prop.y+.5);
    const k=renderer.viewScale;
    if (Math.hypot(mx-center.x,my-center.y+68*k) <= 28*k)
      return {tiles:null,label:prop.interact.label,walkOnto:true,approach:prop.interact.standAt,run:()=>runAction('darts',prop)};
  }

  // Hit the visible actor first. A chamber guest's face can sit over a terminal,
  // and a moving clerk can be between tiles.
  for (const npc of npcs) {
    if ((!npc.wander && npc.def.talk !== 'chambers_justice') || npc.def.talk === 'pet') continue;
    const point = renderer.worldToScreen(npc.actor.x, npc.actor.y);
    const dy = (my-point.y)/renderer.viewScale;
    if (Math.abs(mx-point.x) <= 14*renderer.viewScale && dy >= -82 && dy <= 3) return speakerTarget(npc);
  }

  // Tall props and actors extrude up-screen from their footprint, so a click
  // on a body maps to a ground tile "behind" it. Probe the clicked tile plus
  // three tiles down-screen to include the adult figure's head.
  for (let k = 0; k <= 3; k++) {
    const cx = tx + k, cy = ty + k;

    for (const npc of npcs) {
      if (npc.def.visible && !npc.def.visible()) continue;
      if (npc.def.talk === 'mars_justice') continue;
      if (npc.actor.tileX === cx && npc.actor.tileY === cy) return speakerTarget(npc);
    }
    for (const prop of zone.props) {
      if (!prop.interact || prop.type==='hourswall') continue;
      if (visitingHome()) continue; // a guest looks, but does not use the host's things
      if (prop.visible && !prop.visible()) continue;
      const def = PROPS[prop.type];
      if (!def) continue;
      // Wide signs can project beyond the walk-blocking footprint.
      const hit = def.hitTest ? k === 0 && def.hitTest(renderer, prop, mx, my)
        : cx >= prop.x && cx < prop.x + def.w && cy >= prop.y && cy < prop.y + def.h;
      if (hit) {
        const tiles = [];
        for (let yy = prop.y; yy < prop.y + def.h; yy++)
          for (let xx = prop.x; xx < prop.x + def.w; xx++) tiles.push({ x: xx, y: yy });
        return {
          tiles,
          tableId: prop.tableId,
          label: typeof prop.interact.label === 'function' ? prop.interact.label(prop) : prop.interact.label,
          walkOnto: !!prop.interact.standAt,
          approach: prop.interact.standAt || (prop.type==='bust' ? prop : { x: cx, y: cy }),
          run: () => runAction(prop.interact.action, prop),
        };
      }
    }
    for (const portal of zone.portals) {
      if (portal.lift && k>0) continue;
      if (portal.x === cx && portal.y === cy) {
        return {
          tiles: [{ x: cx, y: cy }],
          label: portal.label,
          walkOnto: true,
          approach: { x: cx, y: cy },
          run: () => useDoor(portal),
        };
      }
    }
  }
  if (isWalkable(tx, ty)) {
    return { tiles: null, label: null, walkOnto: true, approach: { x: tx, y: ty }, run: null };
  }
  return null;
}

canvas.addEventListener('mousemove', (e) => {
  if (!inGame || overlayOpen()) { hover = null; hoverLabel(null); return; }
  hover = targetAt(e.offsetX, e.offsetY);
  if(hover?.door)hover.pointer={x:e.offsetX,y:e.offsetY};
  const next=hover?.door || hover?.tiles?.find(p=>p.to);
  if(next)warmRoom(next.to);
  hoverLabel(hover && hover.label, e.offsetX, e.offsetY);
});

canvas.addEventListener('mouseleave',()=>{ hover=null;hoverLabel(null); });
canvas.addEventListener('click', (e) => {
  if (!inGame || overlayOpen()) return;
  if (performance.now() - pinch.endedAt < 350) return;
  if (docReview.active) {
    stopDocumentReview();
    toast('Document review stopped. Click again to move.');
    return;
  }
  const target = targetAt(e.offsetX, e.offsetY);
  if (!target) return;
  if ($('dialogue').dataset.table) return toast('Use the controls at the table.');
  if (target.display) return runAction('exhibit_tv',target.display);
  if (target.tableId && myDinner() && (myDinner().table-1)%4 === (target.tableId-1)%4) { showDinnerMenu(myDinner()); return; }
  if (['watching', 'sitting'].includes(player.activity)) stopWatchingTV();
  if (dialogueOpen()) hideDialogue();

  approachTarget(target);
});

function approachTarget(target) {
  // On touch screens the walk itself is the first chance to preload the room.
  if(target.approach?.to)warmRoom(target.approach.to);
  let dest;
  if (target.walkOnto) {
    dest = target.approach;
  } else {
    const {x,y} = target.approach;
    // Two figures on the same isometric diagonal cover one another.
    const beside = (tx,ty) => tx-x !== ty-y && isWalkable(tx,ty)
      && !npcs.some(n => (!n.def.visible || n.def.visible()) && n.actor.tileX === tx && n.actor.tileY === ty);
    if (target.speaker) dest = adjacentTile(beside,zone.w,zone.h,x,y,player.tileX,player.tileY);
    dest ??= adjacentTile(isWalkable,zone.w,zone.h,x,y,player.tileX,player.tileY);
  }
  if (!dest) return;

  clickFx = { x: dest.x, y: dest.y, at: performance.now() };
  const run = target.run;
  waitForPlayer(target.speaker);

  if (dest.x === player.tileX && dest.y === player.tileY) {
    player.stop();
    if (run) run();
    return;
  }
  const path = (zone.id==='lq_lobby' ? aislePath(player.tileX,player.tileY,dest):null)
    ?? findPath(isWalkable, zone.w, zone.h, player.tileX, player.tileY, dest.x, dest.y);
  if (!path) { toast("You can't reach that."); return; }
  walkTo(path, run || null);
}

// ---------------------------------------------------------------------------
// Zoom (wheel, +/- keys, HUD buttons, pinch) and sound controls
// ---------------------------------------------------------------------------
let walkScale=1;
function stepZoom(sign){
  const stops=[.6,.62,.64,.68,.72,.8,1,1.2,1.4,1.6,1.8,2];
  const value=zone?.traffic?(sign>0?stops:stops.reverse()).find(z=>(z-renderer.zoom)*sign>0):null;
  setZoom(value??(renderer.zoom+sign*.2));
}
$('dome-view').onclick=()=>setZoom(renderer.zoom===ZOOM_MIN?walkScale:ZOOM_MIN);
function setZoom(value) {
  if(renderer.zoom>=.8)walkScale=renderer.zoom;
  setPref('zoom', renderer.setZoom(value));
  refreshZoomTools();
}
function refreshZoomTools() {
  const domeOverview = renderer.zoom === ZOOM_MIN;
  $('dome-view').hidden=!zone?.traffic;
  $('dome-view').textContent=domeOverview?'Return to street':'Dome overview';
  $('zoom-reset').textContent = domeOverview ? (zone?.outdoor ? 'Dome' : 'Room') : `${Math.round(renderer.zoom * 100)}%`;
  $('zoom-out').title = zone?.id === 'street' ? 'Zoom out to see the Martian biodome' : 'Zoom out';
  $('zoom-out').disabled = renderer.zoom <= ZOOM_MIN;
  $('zoom-in').disabled = renderer.zoom >= ZOOM_MAX;
  $('btn-mute').classList.toggle('muted', prefs.muted);
  $('btn-mute').title = prefs.muted ? 'Sound is off (M)' : 'Sound is on (M)';
}

function syncRoomAudio(onEntry = false) {
  const scene = setMusicZone(zone.id, {
    phase: zone.id === 'courtroom' ? court?.phase
      : zone.id === 'supreme_chambers' && visitingGroup >= 0 ? 'recess' : undefined,
    upgrades: state.upgrades, listening: state.listening,
    homeTrack: visitingHome() ? homeSpeakerTrack() : undefined,
  });
  if (scene.quiet) hush();
  if (onEntry && scene.headphonesPaused) {
    toast('Music paused in court.\nPlease take off your headphones.', 8000);
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'take-off-headphones';
    button.textContent = 'Take off';
    button.setAttribute('aria-label', 'Take off headphones');
    button.onclick = () => {
      button.disabled = true;
      changeMusic('headphones', 'off').catch(() => {}); // act displays any error
    };
    $('toast').append(button);
  } else if (!scene.headphonesPaused && $('take-off-headphones')) {
    $('toast').classList.add('hidden');
  }
}

async function changeMusic(device, track) {
  try { await act({type: 'select_music', device, track}); }
  finally { if (inGame) syncRoomAudio(); }
}

function openMusic(device) {
  if (device === 'apartment_speakers' && visitingHome()) return;
  showMusicDevice(device, openPanel, openSettings, changeMusic);
}

function toggleMute() {
  setPref('muted', !prefs.muted);
  if (prefs.muted) hush();
  unlockAudio();
  applyAudioPrefs();
  refreshZoomTools();
  toast(prefs.muted ? 'Sound off.' : 'Sound on.');
}
function wheelZoom(event) {
  if (!inGame || overlayOpen()) return;
  event.preventDefault();
  setZoom(renderer.zoom * Math.exp(-event.deltaY * 0.0015));
}
canvas.addEventListener('wheel', wheelZoom, { passive: false });
$('avenue-doors').addEventListener('wheel', wheelZoom, { passive: false });
$('zoom-in').addEventListener('click', () => stepZoom(1));
$('zoom-out').addEventListener('click', () => stepZoom(-1));
$('zoom-reset').addEventListener('click', () => setZoom(1));
$('btn-mute').addEventListener('click', toggleMute);

// Two fingers on the canvas pinch the zoom; the tap that follows a pinch is
// swallowed so it does not also send the attorney walking.
const pinch = { points: new Map(), startDistance: 0, startZoom: 1, endedAt: 0 };
const pinchDistance = () => { const [a, b] = [...pinch.points.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch') return;
  pinch.points.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinch.points.size === 2) { pinch.startDistance = pinchDistance(); pinch.startZoom = renderer.zoom; }
});
canvas.addEventListener('pointermove', (event) => {
  if (!pinch.points.has(event.pointerId)) return;
  pinch.points.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinch.points.size === 2 && pinch.startDistance > 0 && inGame && !overlayOpen()) setZoom(pinch.startZoom * pinchDistance() / pinch.startDistance);
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
  canvas.addEventListener(type, (event) => {
    if (pinch.points.size === 2) pinch.endedAt = performance.now();
    pinch.points.delete(event.pointerId);
  });
}

// Browsers hold audio until the first gesture; any click or key starts the score.
// Every gesture also primes speech: Safari lets a page speak only after it has spoken from a gesture once.
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => { unlockAudio(); if (prefs.voices) primeSpeech(); }, { passive: true });

function openSettings() {
  const body = openPanel('Settings');
  const row = (id, label, value) => `<label class="settings-row" for="${id}"><span>${label}</span><input id="${id}" type="range" min="0" max="100" value="${Math.round(value * 100)}"><output>${Math.round(value * 100)}%</output></label>`;
  body.innerHTML = `${row('set-music', 'Music', prefs.music)}${row('set-ambience', 'Ambience', prefs.ambience)}${row('set-sfx', 'Sound effects', prefs.sfx)}
    <label class="settings-row" for="set-zoom"><span>Zoom</span><input id="set-zoom" type="range" min="${ZOOM_MIN * 100}" max="${ZOOM_MAX * 100}" step="5" value="${Math.round(renderer.zoom * 100)}"><output>${Math.round(renderer.zoom * 100)}%</output></label>
    <div class="row-item"><div class="grow"><h4>Mute everything</h4><p>Press M to silence music, voices and effects.</p></div><button id="set-mute" type="button">${prefs.muted ? 'Unmute' : 'Mute'}</button></div>
    <div id="headphone-settings" class="row-item"></div>
    <div class="row-item"><div class="grow"><h4>Character voices</h4><p>Hear robot greetings and automatic oral argument lines, or choose Listen during a Justice reply or the AI debate. Synthetic voices vary by device. Your browser may process speech online.</p>
      <p>${voicesAvailable() ? 'Also hear the witness, opposing counsel and reporter during depositions.' : 'Deposition voices are unavailable in this browser.'} Speech bubbles stay visible with sound off.</p>
      <p id="set-voices-status" class="muted"></p><div class="sidebar-compose-actions"><button id="set-voices-test" type="button" class="small" ${voicesAvailable() ? '' : 'disabled'}>Test deposition voices</button></div></div><button id="set-voices" type="button">${prefs.voices ? 'Voices on' : 'Voices off'}</button></div>
    <p class="settings-note">Ambience controls room sounds like the Data Center fans. Volume and zoom stay in this browser. Your attorney keeps equipment and music choices.</p>`;
  headphoneSettings($('headphone-settings'), () => openMusic('headphones'));
  const bind = (id, apply) => $(id).addEventListener('input', (event) => {
    const value = Number(event.target.value) / 100;
    apply(value);
    event.target.nextElementSibling.textContent = `${Math.round(value * 100)}%`;
  });
  bind('set-music', (value) => { setPref('music', value); applyAudioPrefs(); });
  bind('set-ambience', (value) => { setPref('ambience', value); applyAudioPrefs(); });
  bind('set-sfx', (value) => { setPref('sfx', value); applyAudioPrefs(); sfx('click'); });
  bind('set-zoom', (value) => setZoom(value));
  $('set-mute').addEventListener('click', () => { toggleMute(); $('set-mute').textContent = prefs.muted ? 'Unmute' : 'Mute'; });
  $('set-voices').addEventListener('click', () => { setPref('voices', !prefs.voices); if (!prefs.voices) hush(); applyAudioPrefs(); $('set-voices').textContent = prefs.voices ? 'Voices on' : 'Voices off'; });
  // Use the same pacing and delivery as the live table, without broadcasting.
  const preview = createDepositionAudio(new Map(), npc => ({
    key: 'test:' + npc.slice(5), gender: npc === 'depo_witness' ? 'female' : null, robot: npc === 'depo_reporter',
  }));
  $('panel-close').addEventListener('click', preview.clear, { once: true });
  $('set-voices-test').addEventListener('click', () => {
    const output = $('set-voices-status');
    if (audioScene().quiet || prefs.muted || !prefs.voices) {
      output.textContent = prefs.muted ? 'Unmute to test voices.' : !prefs.voices ? 'Turn on character voices first.' : 'Please test voices outside court.';
      return;
    }
    clearSpeechError(); primeSpeech();
    output.textContent = 'Playing a sample exchange…';
    const report = () => {
      const status = speechStatus();
      const names = status.chosen.filter((entry) => entry.key.startsWith('test:')).map((entry) => `${entry.key.slice(5)}: ${entry.name}`).join(' · ');
      output.textContent = status.lastError ? `The browser could not speak (${status.lastError}). Click or tap the page once, then try again.`
        : `${status.voices} voices available${names ? ` · ${names}` : ''}`;
    };
    preview.play([
      { npc: 'depo_reporter', text: 'We are on the record.' },
      { npc: 'depo_counsel', text: 'Please state your name and your position at Juris Stationers.' },
      { npc: 'depo_witness', text: 'Dana Okafor. I manage operations: the schedule, the bindery floor and deliveries.' },
    ], 'sample', report);
  });
}
$('btn-settings').addEventListener('click', openSettings);

// Every local walk also tells the room where this attorney is heading. The
// room accepts at most 64 steps per message, so a long walk goes in legs.
const WALK_LEG = 64;
function walkTo(path, onArrive = null) {
  if (bubbles.delete('bench')) hush();
  const leg = path.slice(0, WALK_LEG), rest = path.slice(WALK_LEG);
  player.setPath(leg, rest.length ? () => walkTo(rest, onArrive) : onArrive);
  online?.client.sendMove(leg);
}

const dayCycle=personalDay({
  paused:()=>!inGame || !!arrival || document.hidden || (online && (online.status!=='online'||online.awaitingSnapshot)) || (!attending && !justiceChat && (overlayOpen() || dialogueOpen())),
  online:()=>!!online, notify:toast,
  stop:()=>{player.stop();stopWatchingTV();hideDialogue();},
  home:async()=>{
    await enterZone('apartment',{x:2,y:4});
    wakeAtSunrise();
  },
  end:()=>gameOver(DEFAULT_GAMEOVER_TEXT),
});
for(const event of ['keydown','pointerdown','click'])window.addEventListener(event,e=>{
  if(dayCycle.busy()){e.preventDefault();e.stopImmediatePropagation();}
},true);
function overlayOpen() {
  return entering || !!closeArgument || dayCycle.busy() || $('lq-globe').open || !!document.querySelector('.exhibit-reader[open]') || desk.isOpen() || !$('email').classList.contains('hidden')
      || !$('panel').classList.contains('hidden')
      || !$('gameover').classList.contains('hidden');
}

function moveBy(dx, dy) {
  if (!inGame || entering || overlayOpen() || dialogueOpen() || player.walking || docReview.active) return;
  if (['watching', 'sitting'].includes(player.activity)) stopWatchingTV();
  const dest = { x: player.tileX + dx, y: player.tileY + dy };
  if (!isWalkable(dest.x, dest.y)) return;
  walkTo([dest]);
}

// Keyboard equivalent of choosing a nearby object or a doorway on the ground.
function interactNearby() {
  if (player.walking) return;
  const nearby = [];
  const touch = (x, y, w = 1, h = 1) =>
    player.tileX >= x - 1 && player.tileX <= x + w && player.tileY >= y - 1 && player.tileY <= y + h;
  for (const prop of zone.props) {
    if (!prop.interact || visitingHome() || (prop.visible && !prop.visible())) continue;
    const def = PROPS[prop.type];
    if (def && touch(prop.x, prop.y, def.w, def.h)) {
      const label = prop.interact.label;
      const run=()=>runAction(prop.interact.action,prop);
      const fn=prop.type==='firmdirectory'
        ? ()=>approachTarget({walkOnto:true,approach:prop.interact.standAt,run}) : run;
      nearby.push({label:typeof label==='function'?label(prop):label,fn});
    }
  }
  for (const {def,actor} of npcs)if(def.talk && (!def.visible||def.visible()) && touch(actor.tileX,actor.tileY)){
    if (def.talk === 'mars_justice' && !court.canTalk(court.members[def.seat])) continue;
    nearby.push({label:'Talk to '+npcName(def),fn:()=>talkTo(def)});
  }
  for (const portal of zone.portals) {
    if (touch(portal.x, portal.y)) {
      nearby.push({ label: portal.label, fn: () => useDoor(portal) });
    }
  }
  if (!nearby.length) { toast('Move beside a door or an object to use it.'); return; }
  if (nearby.length === 1) {
    nearby[0].fn();
  } else {
    showDialogue({ name: zone.name, text: 'Choose a nearby door or object.', choices: [...nearby, { label: 'Cancel' }] });
  }
  if (dialogueOpen()) $('dialogue-choices').querySelector('button')?.focus();
}

// Both the station controls and clicks on the fixtures use the normal walker.
// This also makes off-screen stations reachable with a keyboard or a phone.
const stationNames = {
  great_hall: {court_information:'Information Desk',chief_gallery:'Talk to the busts'},
  tailor: {tailoring:'Try on a suit',ties:'Tie shop',hat_rack:'Hat rack',accessories:'Shop',wardrobe:'Wardrobe',suit_rail:'Suit rail'},
  office:{firm_lift:'Elevator',research:'Desk research',shop_office:'Office upgrades'},associates:{research:'Desk research',speakers:'Speakers'},
  apartment:{wardrobe:'Wardrobe',paintings:'Paintings',rest:'Sleep',speakers:'Speakers'},
  law_school:{class:'Professor Jev',ethics_quiz:'Ethics quiz',ethics_question:'Ask about ethics'},jail:{interview:'Visiting table',prisoner_interview:'Client interview'},
  attorneys_lobby:{mateo_line:'Call Mateo · Case law'},
  defender:{tribute:'John Adams',case_file:'Client file',defense_clerk:'Nora · Case law'},prosecutor:{tribute:'Preet Bharara',case_file:'Charging summary',da_clerk:'Mateo · Case law'},
  courtroom:{bailiff:'Derek Balam',vega:'Vega v. Movemo',judge:'Meet the justices',us_bench:'U.S. bench',press:'Talk to the press'},district_court:{district_judge:'Mock Jury',district_staff:'Tim Tungsten · Clerk',chambers:'Judge’s Chambers',press:'Talk to the press'},
  newsroom:{earth_news:'LegalQuants stories',press:'Go on air'},registry:{registry:'Attorney registry',visitor_ledger:'Visitor ledger'},judges_chambers:{justice_library:'Justices Library',create_judge:'Judge design terminal',production_schedule:'Production Schedule'},
  widget_exec:{widget_lift:'Elevator'},widget_board:{widget_lift:'Elevator'},
  widget_legal:{widget_lift:'Elevator'},
  widget_sales:{widget_lift:'Elevator',market:'Market quotes'},
  datacenter: {mining_crew:'Mara · Guided tour',ops_console:'Operations console'},
  depot: {manifest:'Dispatch',shop_apartment:'Home deliveries',equipment:'Equipment',rover_driver:'Bobby · Rover Driver',collectibles:'Collectibles',wishlist:'Wishlist',paintings:'Paintings',owned:'Owned'},
  widget: {widget_lift:'Elevator',widget_preview:'Preview in-house counsel'},
  conference_room: {firm_lift:'Elevator',deposition:'Deposition training',review_objections:'Review file',exhibit_tv:'Exhibits'},
  sidebar: {darts:'Play darts',jukebox:'Jukebox'},
  law_library: {treatise:'Treatises',reports:'My Library',notes:'My Notes',rules:'Search Rules',compare:'Case study',us_atlas:'U.S. sources',world_atlas:'World'},
  lq_lobby:{lq_assess:'Take LQ Assess',lq_join:'Join Us'},
  lq_lab:{lq_review:'Tabular review',lq_playbook:'Playbooks',lq_routing:'Model routing',lq_plugins:'Astra for Law'},
  lq_regulatory:{regulatory_map:'Global Regulatory Map',ray_guide:'AI contracts',ray_profiles:'Profiles'},
  lq_conference:{sit:'Take a seat',meeting:'LQ Archive'},
  supreme_chambers:{justice_library:'Justices Library',sit:'Take a seat'},
  corner_office:{firm_lift:'Elevator'},
  linda_office:{firm_lift:'Elevator',sit:'Take a seat'},
  barbershop:{sit:'Sit on the bench'},
  lq_hq: {ask_lq:'Ask LQ-AI',lq_terminal:'Find LQ · Discovery Terminal'},
};
// The pins use door coordinates rather than a second set of screen positions.
let doorPins = [], shownPin;
function positionDoors() {
  if(!doorPins.length || (!hover?.door && !shownPin))return;
  let active=hover?.door;
  // Walking and zooming move the façade under a stationary pointer.
  if(active && hover.pointer){
    const {x,y}=hover.pointer;
    const {gx,gy}=renderer.screenToWorld(x,y);
    if(facadeAt(renderer,doorPins,x,y)!==active && (Math.round(gx)!==active.x || Math.round(gy)!==active.y)){
      hover=null;
      active=null;
    }
  }
  const item=active&&!overlayOpen() ? doorPins.find(d=>d.door===active) : null;
  if(shownPin && shownPin!==item)shownPin.pin.hidden=true;
  shownPin=item;
  if(!item)return;
  const {door,pin}=item;
  const at=renderer.worldToScreen(door.x,door.y);
  const x=Math.round(Math.min(canvas.clientWidth-105,Math.max(105,at.x)));
  const y=Math.round(Math.max(128,at.y-Math.max(50,renderer.viewScale*108)));
  pin.hidden=false;
  if(pin.screenX===x&&pin.screenY===y)return;
  pin.screenX=x;pin.screenY=y;
  pin.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
}
// The station bar wraps as doors, visiting Justices and live events change.
new ResizeObserver(([entry]) => {
  $('game').style.setProperty('--stations-height', Math.ceil(entry.contentRect.height)+'px');
}).observe($('station-tools'));
function refreshStations(force=false) {
  const bar = $('station-tools');
  if(!force && bar.dataset.zone===state.zone && bar.dataset.mansion===(zone.poolRoom?'pool':String(!!zone.mansion)) && bar.dataset.visiting===String(visitingHome()))return;
  bar.dataset.visiting=String(visitingHome());
  bar.dataset.mansion=zone.poolRoom?'pool':String(!!zone.mansion);
  if(visitingHome()&&!zone.mansion){bar.replaceChildren();$('avenue-doors').replaceChildren();doorPins=[];return;}
  bar.dataset.zone = state.zone;
  bar.setAttribute('aria-label',zone.id==='street'?'Quick travel':'Walk to a station');
  bar.replaceChildren();
  $('avenue-doors').replaceChildren();
  doorPins = [];
  if(zone.id==='lq_conference'){
    const stamp=document.createElement('span');
    stamp.className='archive-stamp';
    stamp.textContent='Replay · '+COMMITTEE_DATE+' · '+(prefs.committee?'Playing':'Off');
    bar.append(stamp);
  }
  if (zone.id === 'street') {
    for(const [id,label] of [['home','Go Home'],['work','Go to Work']]){
      const quick=document.createElement('button');
      quick.type='button';
      quick.dataset.station=id;
      quick.textContent=label;
      quick.onclick=()=>{
        if(overlayOpen())return;
        hideDialogue();
        if(renderer.zoom===ZOOM_MIN)setZoom(1);
        if(id==='home')return travelTo('apartment');
        // The street opens directly into the firm. On the first online
        // commute use its connecting door to unlock the shared floor.
        if(!online)return enterZone('office');
        if(state.visited.includes('associates'))return travelTo('associates');
        return enterZone('office',null,0,()=>enterZone('associates'));
      };
      bar.append(quick);
    }
    doorPins = zone.portals.map(door=>{
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.textContent = ({lobby:'The Tudor',great_hall:'Supreme Court of Mars',lq_lobby:'LQ HQ',newsroom:door.label})[door.to] || CAMPUS[door.to][1];
      pin.setAttribute('aria-label', door.label);
      pin.title = door.label;
      pin.onclick = () => {
        if (overlayOpen()) return;
        hideDialogue();
        approachTarget({walkOnto:true,approach:door,run:()=>useDoor(door)});
      };
      $('avenue-doors').append(pin);
      pin.hidden=true;
      const key=({office:'tower',lobby:'tudor',great_hall:'court_plaza',sidebar:'tavern',law_library:'library',barbershop:'barber',lq_lobby:'lqhq'})[door.to]||door.to;
      const prop=zone.props.find(p=>p.type==='bldg_'+key);
      return {door,pin,key,prop,width:PROPS[prop.type].w};
    });
  }
  for(const door of zone.portals.filter(d=>d.station)){
    const b=document.createElement('button');
    b.type='button'; b.dataset.station=door.villaRoom || (door.lift?'lq_lift':door.to); b.title=door.label; b.textContent=door.station;
    b.onclick=()=>{
      if(overlayOpen())return;
      hideDialogue();
      if(player.activity==='sitting')stopWatchingTV();
      approachTarget({walkOnto:true,approach:door,run:()=>useDoor(door)});
    };
    bar.append(b);
  }
  if(zone.id==='supreme_chambers' && !npcs.length){
    const status=document.createElement('span');
    status.className='archive-stamp';
    status.textContent='The justices will be back at recess.';
    bar.append(status);
  }
  for(const npc of npcs.filter(n=>n.def.talk==='chambers_justice')){
    const b=document.createElement('button');
    b.type='button';b.dataset.station=npc.def.justiceId;
    b.textContent=npc.def.name;b.title='Ask '+npc.def.fullName;
    b.onclick=()=>{
      if(overlayOpen())return;
      hideDialogue();
      if(player.activity==='sitting')stopWatchingTV();
      approachTarget(speakerTarget(npc));
    };
    bar.append(b);
  }
  if (zone.id === 'judges_chambers') {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.station = 'debate';
    button.textContent = 'AI debate';
    button.title = 'How much authority should an AI agent have?';
    button.onclick = () => {
      if (overlayOpen()) return;
      dismissSpeech('visitor-question');
      dismissSpeech('visitor-reply');
      const body = openPanel('AI delegation');
      justiceChat = openDebate(body, online?.client, () => $('panel-close').click());
    };
    bar.append(button);
  }
  if (zone.id==='courtroom' && court && !online?.room.moot && !online?.room.hearing) {
    const b=document.createElement('button');
    b.type='button'; b.dataset.station='recess';
    b.textContent=court.gathered?'End recess':court.phase==='recess'?'Gather all nine':'Call a recess';
    b.title='For your visit only. The regular schedule resumes at the next change.';
    b.onclick=()=>{if(!overlayOpen())toggleRecess();};
    bar.append(b);
  }
  if(zone.id==='courtroom' || (zone.id==='great_hall' && online?.room.moot)){
    const button=document.createElement('button');
    button.type='button';
    button.dataset.station='live_moot';
    button.textContent=mootLabel();
    button.title=online?.room.moot ? 'Join the gallery for '+online.room.moot.name : 'Type your answers at the lectern';
    button.onclick=()=>{if(!overlayOpen())visitLiveMoot();};
    bar.append(button);
  }
  if(zone.id==='district_court'){
    const kids=document.createElement('button');
    kids.type='button';kids.dataset.station='kids_court';
    kids.textContent='Kids’ Court · Adults';
    kids.title='Practice being a witness in a pretend case';
    kids.onclick=()=>{if(overlayOpen())return;hideDialogue();stopWatchingTV();kidsCourt.open();};
    bar.append(kids);
  }
  if(zone.id==='district_court'&&districtTrial.watchable){
    const watch=document.createElement('button');
    watch.type='button';watch.dataset.station='watch_hearing';
    watch.textContent='Watch live';
    watch.title='Take a gallery seat for Mars v. Moneybags';
    watch.onclick=()=>{
      if(overlayOpen())return;
      hideDialogue();stopWatchingTV();districtTrial.watch();
    };
    bar.append(watch);
  }
  const stations = zone.poolRoom ? {swim:'Swim',dry_off:'Step out'}
    : zone.mansion && visitingHome() ? {leave_mansion:'Leave villa'}
    : zone.mansion ? {private_library:'Private library',wardrobe:'Wardrobe',rest:'Sleep',speakers:'Speakers',leave_mansion:'Leave villa'}
    : stationNames[state.zone] || {};
  for (const [action,label] of Object.entries(stations)) {
    const prop = zone.props.find(p=>p.interact?.action===action && (!p.visible||p.visible()));
    if (action === 'speakers' && !prop) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.station = action;
    b.textContent = action==='rest'&&online?'Rest':label;
    b.title = action==='rest'&&online?'Rest for tonight':typeof prop?.interact.label==='string'?prop.interact.label:label;
    if(action==='district_judge'&&(districtTrial.active||districtTrial.watchable)){
      b.title=b.textContent=districtTrial.active?'Resume trial':'Join trial';
    }
    b.onclick = () => {
      if (overlayOpen()) return;
      const speaker=!prop && npcs.find(n=>n.def.talk===action);
      if(action==='exhibit_tv'||(!prop&&!speaker))return runAction(action,prop);
      hideDialogue();
      if (['watching','sitting'].includes(player.activity)) stopWatchingTV();
      if(action==='district_judge'&&(districtTrial.active||districtTrial.watchable))return districtTrial.open();
      if(action==='sit')return approachSeat();
      if(action==='judge') return openBench(prop);
      if(speaker){
        approachTarget(speakerTarget(speaker));
        return;
      }
      approachTarget({walkOnto:!!prop.interact.standAt,approach:prop.interact.standAt||prop,run:()=>runAction(action,prop)});
    };
    bar.append(b);
  }
}

function updateQuickActions() {
  refreshStations();
  const mail = $('btn-mail');
  if (!mail) return;
  const access = mailAccess();
  mail.disabled = !access;
  mail.title = online && !mailWork() ? (access ? 'BarMail on your work phone: read only until you sit at your assigned desk (B)' : 'Online, BarMail runs at the desks on the Associates’ Floor') : hasUpgrade('work_phone') ? 'Open BarMail on your work phone (B)' : claimedDesk ? 'Open BarMail at your desk (B)' : access ? 'Open BarMail on your office computer (B)' : 'Buy the Work Phone to use BarMail outside the office';
  const room = $('room-action');
  room.classList.toggle('hidden', state.zone !== 'courtroom');
  room.textContent = 'Talk to Derek Balam';
  $('room-service').classList.toggle('hidden', !['sidebar','courtroom'].includes(state.zone));
  $('room-service').textContent = state.zone === 'sidebar' ? 'Order a drink'
    : court ? 'Court docket · ' + COURT_LABELS[court.phase] : 'Court docket';
  $('room-board').classList.toggle('hidden', !['sidebar','associates'].includes(state.zone));
  $('room-arcade').classList.toggle('hidden', state.zone !== 'sidebar');
  $('room-roster').classList.add('hidden');
}

// ---------------------------------------------------------------------------
// Interactions
// ---------------------------------------------------------------------------
const activities=domeActivities({
  catalog:()=>openShop('Shipping Depot · Catalog', APARTMENT_UPGRADES),reportPurchase,openButlerName,
  mansion:()=>{$('panel-close').click();return enterZone('apartment',null,0,null,{mansion:true});},
  refreshStations:()=>refreshStations(true),
  act,openPanel,guideTo,refresh:()=>{
    player.look=playerLook();sendLook();updateHUD();
    const pet=npcs.find(n=>n.def.id==='pet');
    if (pet) pet.actor.look=pet.def.look();
  },notify:toast,sound:sfx,
  close:()=>$('panel-close').click(),
  go:(id,pos,lift=false)=>{$('panel-close').click();return lift?enterZone(id,pos):travelTo(id,pos);},online:()=>!!online,
  seat:x=>{watchReturnPos={x,y:8};player.x=x;player.y=7;player.facing=1;player.activity='sitting';},
  onAir:live=>{for(const p of ZONES.newsroom.props)if(['studio_cam','newsdesk'].includes(p.type))p.live=live;},
  stand:stopWatchingTV,end:gameOver,research:openRuleLibrary,publicRules:()=>readingRoom('rules'),publicSources:()=>readingRoom('us_atlas'),practice:()=>readingRoom('study')
});
function readingRoom(action,checkCode,returnToMail){
  return openCampus(action, openPanel, state.practicePack, {
    checkCode, returnToMail, remember: activities.remember, notes: state.zone==='law_library' ? activities.actions.notes : null,
  });
}
let student=null,soloTurn=0,classTimer=null;
function professorLine(text){
  chatLine({name:'Professor Jev',text});
  bubbles.set('npc:claus',{text,until:performance.now()+9500});
}
function voiceLesson(index){
  // Speak the local script only. Chat includes the student's display name.
  if(student && !overlayOpen() && Number.isSafeInteger(index) && index>=0)narrate(LESSON[index%LESSON.length][0]);
}
function askStudent(){
  professorLine(coldCall(state.name,soloTurn));
  voiceLesson(soloTurn);
  clearTimeout(classTimer);
  classTimer=setTimeout(()=>{if(student&&!online){soloTurn++;askStudent();}},CLASS_TURN_MS);
}
function seatStudent({x,y}){
  remember('claus');
  student={x,y};watchReturnPos={x,y:y+1};player.stop();
  Object.assign(player,{x,y,activity:'sitting',facing:-1});
  if(!online){
    showChat('class');
    soloTurn=0;askStudent();
  }
  chatNotice('Answer in chat or type Pass. Walk away to leave class.');
  focusChat();
}
function approachSeat(){
  const peers=Object.values(online?.room.players||{});
  const chair=zone.props.find(p=>p.interact?.action==='sit'&&!peers.some(
    s=>s.zone===zone.id&&s.activity==='sitting'&&s.x===p.x&&s.y===p.y));
  if(!chair)return toast('Every seat is taken.');
  approachTarget({walkOnto:true,approach:chair.interact.standAt,run:()=>runAction('sit',chair)});
}

function askGuide(role,quiz=false) {
  const title=role==='professor'?'Professor Jev':'Derek Balam';
  openNpcLessons(openPanel(title),role,state.practicePack,!!serverFeatures?.jev,quiz,
    code=>readingRoom(code?'checks':'us_atlas',code));
}

function runAction(action, prop = null) {
  const host=npcs.find(n=>n.def.talk===action && !n.def.justiceId);
  if(host)remember(host.def.id);
  else if(action==='ethics_question'||action==='ethics_quiz')remember('claus');
  else if(action==='mateo_line')remember('prosecutor_clerk');
  if(action==='mateo_line' && zone.id==='attorneys_lobby') return askLawClerk('mateo');
  if(action==='ethics_question' && zone.id==='law_school') return askGuide('professor');
  if(action==='ethics_quiz' && zone.id==='law_school') return askGuide('professor',true);
  if(action==='manifest')return openManifest();
  if(action==='equipment'&&zone.id==='depot')return openShop('Rover bay · Equipment',APARTMENT_UPGRADES,true);
  if(action==='class'&&zone.id==='law_school'){
    narrate('Welcome to class. Take a seat for the missing mugs case, or try my ethics quiz.');
    if(student)return showDialogue({name:'Professor Jev',text:'You’re seated. You can return to class chat or ask a private ethics question.',
      choices:[{label:'Class chat',fn:focusChat},{label:'Quiz me',fn:()=>askGuide('professor',true)},{label:'Ask about ethics',fn:()=>askGuide('professor')}]});
    return showDialogue({name:'Professor Jev',text:'Take a seat. I’ll call on you by name. Answer in chat or type Pass.',
      choices:[{label:'Quiz me',fn:()=>askGuide('professor',true)},{label:'Ask about ethics',fn:()=>askGuide('professor')},{label:'Take a seat',fn:()=>{
        const bench=zone.props.find(p=>p.type==='tier'&&!Object.values(online?.room.players||{}).some(s=>s.zone===zone.id&&s.x===p.x&&s.y===p.y));
        if(!bench)return toast('Every seat is taken. Watch the discussion in chat.');
        approachTarget({walkOnto:true,approach:bench.interact.standAt,run:()=>runAction('class_seat',bench)});
      }},{label:'Stay standing'}]});
  }
  if(action==='class_seat')return online?online.client.sendStudent(prop.x,prop.y):seatStudent(prop);
  if(Object.hasOwn(activities.actions,action))return activities.actions[action]();
  if (action==='private_library' && zone.mansion) return readingRoom('rules');
  if (action==='dry_off' && zone.poolRoom) return approachTarget({walkOnto:true,approach:{x:5,y:6}});
  if (action==='swim' && zone.poolRoom) return approachTarget({walkOnto:true,approach:{x:7,y:4}});
  if (action==='leave_mansion' && zone.mansion) return useDoor(zone.portals[0]);
  if (action==='degree' && homeHas('degree')) return showDialogue({name:'University of Mars School of Law',text:'Juris Doctor · '+homeDiploma()+' · Awarded for 100 correct BarMail answers.'});
  if (action==='aquarium' && homeHas('aquarium')) return showDialogue({name:'Martian Aquarium',text:homeFish().map(id=>FISH[id][0]).join(' · ') || 'Catch your first fish at Tudor Pond to see its hologram here.'});
  if (action === 'darts' && zone.id === 'sidebar') return openDarts(openPanel, () => Math.max(0,(state.slowUntil || 0) - now()));
  if (['law_library','lq_hq'].includes(zone.id) && ['rules','compare','us_atlas','world_atlas','ask_lq'].includes(action)) return readingRoom(action);
  switch (action) {
    case 'chambers': return enterZone('judges_chambers');
    case 'glare': toast('Mr. Hardsell glares at you.');break;
    case 'email': openEmail(); break;
    case 'doc_review': desk.open('files'); break;
    case 'rules': openRuleLibrary(); break;
    case 'shop_office': openShop('Office Upgrades', OFFICE_UPGRADES); break;
    case 'speakers': case 'jukebox': if (prop?.device) openMusic(prop.device); break;
    case 'exhibit_tv':
      if (depo.timed()) return toast('Review exhibits between questions. The objection clock is running.');
      showScreen(prop);
      break;
    case 'widget_preview': return openWidgetPreview(openPanel);
    case 'tailoring':
      mountTailor(openPanel('Tailor · Fitting room'), state, async outfit => {
        try { await dispatch({type:'buy_outfit',outfit}); }
        finally { if (player) player.look=playerLook(); updateHUD(); sendLook(); }
      }, ()=>$('panel-close').click());
      break;
    case 'suit_rail': openShop('Tailor · Suit rail',TAILOR_FURNITURE); break;
    case 'shop_apartment': openShop('Shipping Depot · Catalog', APARTMENT_UPGRADES); break;
    case 'paintings': openPaintings(); break;
    case 'record': openRecord(); break;
    case 'rest': doRest(); break;
    case 'research': return openRuleLibrary();

    case 'haircut': openBarber(prop); break;
    case 'sidebar_sit': sitInSidebar(prop); break;
    case 'steakhouse_booth': {
      const visit = myDinner();
      if (visit?.table === prop.tableId) showDinnerMenu(visit);
      else {
        let seat=prop.tableId;
        if(prop.type==='grilltable'&&online?.room.dining.some(v=>v.table===seat))seat+=4;
        requestDinner(seat, 'sit');
      }
      break;
    }
    case 'reading_table':
      if(!online?.room.me?.suite)return toast('Reserved for private suite residents.');
      return sitAtDesk(deskById('S'+(online.room.me.suite-100)));
    case 'desk_chair': sitAtDesk(deskById(prop.forDesk));break;
    case 'desk_sit': sitAtDesk(prop); break;
    case 'bartender': openBartender(); break;
    case 'high_scores': openHighScores(); break;
    case 'arcade': openArcade(); break;
    case 'paperstack': openPaperStack(); break;
    case 'judge': openBench(prop); break;
    case 'us_bench': openBench(court.bench, 4, true); break;
    case 'lq_terminal': openLQGlobe(action); break;
    case 'vega': if(zone.id==='courtroom')districtTrial.open(); break;
    case 'district_judge':
      if (zone.id==='district_court') districtTrial.open();
      break;
    case 'sit': {
      stopWatchingTV();
      visitorChair=prop;
      watchReturnPos={...prop.interact.standAt};
      online?.client.sendChair(prop.x,prop.y);
      player.stop();
      player.x=prop.x;player.y=prop.y;player.facing=1;player.activity='sitting';
      const linda=zone.id==='linda_office',barber=zone.id==='barbershop';
      const choices=[{label:'Stay seated'},{label:'Stand up',fn:stopWatchingTV}];
      if(linda)choices.unshift({label:'Talk to Linda',fn:()=>talkToLinda(zone.npcs[0])});
      showDialogue({name:linda||barber?zone.npcs[0].name:zone.name,choices,
        text:linda?'“Please, have a seat. Let’s go over your cases.”':barber?'“Make yourself comfortable. I’ll be with you in a minute.”':
          zone.id==='supreme_chambers'?'You settle in at the justices’ conference table.':zone.id==='lq_conference'?'You take a seat at the committee table.':'You take a seat overlooking the District Court.'});
      break;
    }
    case 'garden_seat':
      stopWatchingTV();
      watchReturnPos={x:player.x,y:player.y};
      player.stop();
      player.x=prop.x; player.y=prop.y; player.activity='sitting';
      showDialogue({name:'Dome Garden',text:prop.x===8?'Something with three eyes is watching you from the reeds. Cast from the path to your right.':prop.x===47?'A ripple drifts across Holmes Lake. Fish at the smaller pond opposite The Tudor.':'The air smells of wisteria. Beyond the glass, the red cliffs catch the last light.',
        choices:[{label:'Stay seated'}, {label:'Stand up',fn:stopWatchingTV}]});
      break;
    case 'district_gallery':
      stopWatchingTV();
      watchReturnPos = { x: player.x, y: player.y };
      player.stop();
      player.x = prop.x; player.y = prop.y;
      player.facing = 1;
      player.activity = 'sitting';
      showDialogue({ name: prop.section + ' · Gallery', text: (districtTrial.judge ? districtTrial.judge.name+' is presiding.' : 'Select a judge at the empty bench.')+' The jury sits to your left and the witness box to your right.',
        choices: [{label:'Private or shared hearing',fn:districtTrial.open},{ label: 'Stand up', fn: stopWatchingTV }, { label: 'Stay seated' }] });
      break;
    case 'flavor_coffee':
      drinkCoffee();
      break;
    case 'espresso': drinkEspresso(); break;
    case 'snack': eatSnack(); break;
    case 'eat_ramen': eatApartmentFood('ramen'); break;
    case 'cook_meal': eatApartmentFood('meal'); break;
    case 'watch_tv': watchTV(); break;
    case 'whiskey': offerWhiskey(); break;
    case 'moneybags_safe': openMoneybagsSafe(); break;
    case 'conflict_files': openConflictedFiles(); break;
    case 'elevator': openElevator(); break;
    case 'directory': openDirectory(); break;
    case 'apt_door': useApartmentDoor(prop); break;
    case 'zen_garden': openZenGarden(); break;
    case 'review_objections': return depo.review();
    case 'deposition': openDeposition(); break;
    case 'justice_library': openJusticeLibrary(openPanel('Justices Library')); break;
    case 'chief_gallery': showChiefGallery(); break;
    case 'court_information': visitCourtDesk(prop); break;
    case 'court_plaque':
      if (prop.type === 'bust') askBust(prop);
      else if (prop.type === 'lectern') openLectern(prop);
      else openPlaque(prop);
      break;
    case 'read_plaque': openPlaque(prop); break;
    case 'ops_console': openOpsConsole(); break;
    case 'treadmill': {
      // Touch Linda's treadmill and Linda notices, whether she is on it or at her desk.
      const walking = npcs.find((npc) => npc.def.id === 'linda')?.actor.activity === 'treadmill';
      const lines = walking
        ? ['Linda, mid-stride, looks at you weird.', 'Linda does not break pace. She does look at you weird.', 'Linda glances down from the console and looks at you weird. “2.4 miles an hour. Do not touch it.”']
        : ['Linda looks at you weird.', 'Linda looks up from her file and looks at you weird. “That is my treadmill.”', 'Linda looks at you weird and slowly writes something down.'];
      showDialogue({ name: 'Linda Firestone, Partner', text: lines[Math.floor(Math.random() * lines.length)] });
      break;
    }
    case 'go_associates':
      showDialogue({ name: 'Workstations', text: 'The online firm keeps its computers on the Associates’ Floor. Claim a desk there to open BarMail.',
        choices: [{ label: 'Go to the Associates’ Floor', fn: () => travelTo('associates', { x: 16, y: 6 }) }, { label: 'Stay here' }] });
      break;
    default: break;
  }
}

function npcName(def) { return typeof def.name === 'function' ? def.name() : def.name; }

function askLawClerk(id){
  openCaseLaw(openPanel('Case law · '+(id==='nora'?'Nora':'Mateo')),id,!!serverFeatures?.courtListener);
}

function talkToClerk(def){
  const id=def.look.robotLawClerk, name=def.name;
  const ask={label:'Ask about case law',fn:()=>askLawClerk(id)};
  if(id==='nora')return showDialogue({name,text:def.line,
    choices:[ask,{label:'Goodbye'}]});
  showDialogue({name,text:def.line+' I can help you research public opinions.',choices:[
    ask,
    {label:'I understand. Keep it private.'},
    {label:'Insist · −'+CLERK_COST+' Ethics'+(state.ethics<=CLERK_COST?' · Ends your run':''),fn:async()=>{
      const disclosure='The loading assistant saw Lithy-Um move a crate, but couldn’t see inside. The scanner lost power before the return entry. We still don’t know if the mineral sample was ever packed.';
      try{
        const {result,ended}=await act({type:'insist_clerk'});
        const consequence='You lost '+result.loss+' Ethics for pressing the clerk.';
        if(ended)return gameOver('Mateo told you, “'+disclosure+'” '+consequence+' Your license was revoked.');
        showDialogue({name,text:disclosure+'\n\n'+consequence,choices:[{label:'Leave it there'}]});
      }catch{ /* act displays the account error. */ }
    }},
  ]});
}

const pendingEncounters=new Set();
function remember(id) {
  if(!id||visitingHome()||state.met?.[id]?.place===zone.id||['depo_witness','depo_counsel'].includes(id))return;
  const key=zone.id+'|'+id;
  if(pendingEncounters.has(key))return;
  pendingEncounters.add(key);
  dispatch({type:'encounter',id}).then(desk.refreshCharacters).catch(()=>{}).finally(()=>pendingEncounters.delete(key)); // optional journal, never block a service
}
function talkTo(def) {
  if(def.relief)toast('Covering this shift during jury service.');
  else if(!def.justiceId)remember(def.id);
  const invitation={
    sidebar_host:['Welcome to Shannon’s. What can I get you?','See the menu'],
    prisoner_interview:['One more espresso. One more filing. The clerk closes at five! Can we speak in private?','Start private interview'],
    registry:['Welcome to the State Bar of Mars. How can I help?','Open registry'],
    press:['Do you have a statement for the record?','Talk to the press · '+CAREERS[state.career].name],
    interview:['Are you here about the missing sample?','Open interview notes'],
  }[def.talk];
  if(def.talk==='tailoring')return showDialogue({name:def.name,
    text:'Let’s find a suit that fits. I keep silk ties and bow ties beside the velvet bench.',
    choices:['tailoring','ties','hat_rack','accessories','wardrobe'].map(action=>({
      label:stationNames.tailor[action],fn:()=>runAction(action),
    })).concat({label:'Goodbye'})});
  if(invitation)
    return showDialogue({name:def.name,text:invitation[0],choices:[{label:invitation[1],fn:()=>def.talk==='sidebar_host'?openBartender():runAction(def.talk)},{label:'Goodbye'}]});
  if (def.talk === 'mars_justice') return talkToJustice(court?.members[def.seat]);
  if (def.talk === 'chambers_justice') {
    const member=npcs.find(n=>n.def===def);
    if(!member)return toast('The justices have returned to court.');
    waitForPlayer(member);
    member.actor.facing=player.x>member.actor.x?1:-1;
    return askJusticeAt(member);
  }
  if (def.wander) waitForPlayer(npcs.find(npc=>npc.def===def));
  if (def.topics) {
    const name=def.name;
    const choices=def.topics.map(([label,text])=>({label,fn:()=>showDialogue({
      name,text,choices:[{label:'Ask another question',fn:()=>talkTo(def)},{label:'Goodbye'}],
    })}));
    if(['rover_driver','mining_crew'].includes(def.talk))choices.unshift({label:'QuickShip manifest',fn:openManifest});
    if(def.id==='mara_calder'){
      const npc=npcs.find(n=>n.def===def);
      npc.actor.stop();
      choices.unshift({label:'Give me a guided tour',fn:()=>tourDataCenter({npc,zone,player,walkTo,isWalkable,toast})});
    }
    if(def.talk==='rover_driver')choices.push({label:'Browse the catalog',fn:()=>runAction('shop_apartment')});
    return showDialogue({name,text:def.line,choices:[...choices,{label:'Goodbye'}]});
  }
  if(def.look?.robotLawClerk)return talkToClerk(def);
  if(def.id==='da_secretary')return showDialogue({name:def.name,text:def.line,choices:[
    {label:'Call Mateo about case law',fn:()=>askLawClerk('mateo')},{label:'Goodbye'},
  ]});
  if(def.talk==='tribute')return runAction('tribute');
  if(def.talk==='about')return showDialogue({name:def.name,text:def.line});
  if(['class','press'].includes(def.talk))return runAction(def.talk);

  if (def.talk === 'grill_waiter') {
    const visit = myDinner();
    if (visit) showDinnerMenu(visit);
    else if(!cafeTurnAway())showDialogue({ name: DINING_SPEAKER, text: 'Welcome to Mothership Cafe. Take either open chair at a table. I’ll bring the menu.' });
    return;
  }
  if (def.talk === 'district_staff') {
    const label=districtTrial.judge?'Resume trial':'Select judge';
    const text=districtTrial.judge && def.id==='district_reporter'
      ? districtTrial.judge.name+' is presiding. I have your practice notes right here.' : def.note;
    const choices=[{label,fn:districtTrial.open}];
    if(def.id==='district_clerk')choices.push({label:'Kids’ Court · Adults',fn:kidsCourt.open},{label:'Where are the judges?',fn:()=>showDialogue({name:'Tim Tungsten',
      text:'Five visiting judges take district cases. The Supreme Court robots follow a separate public schedule.',
      choices:[{label:'Visiting judges · Chambers',fn:()=>guideTo('judges_chambers')},...MARS_JUSTICES.map(j=>{
        const location=justiceZone(j.justiceId,viewMinute())||'courtroom';
        return {label:j.surname+' · '+CAMPUS[location][1],fn:()=>guideTo(location)};
      })]})});
    return showDialogue({name:def.name,text,choices:[...choices,{label:'Goodbye'}]});
  }
  if (def.talk === 'staff_note') {
    showDialogue({ name: def.name, text: def.note });
  } else if (def.talk === 'bailiff') {
    showDialogue({
      name: def.name,
      text: court.gathered ? 'All nine are here. Choose Meet the justices to start a conversation.' : court.phase === 'recess' ? 'Welcome, counsel. During recess you’ll find four robots on the floor, three in chambers and two out visiting. Choose Meet the justices to find one.'
        : 'Please keep the center aisle clear. You can talk to the justices at the next recess.',
      choices: [
        {label:'Simulated oral argument · Ask Supreme Court',fn:()=>openLectern()},
        {label:'Vega v. Movemo, LLC · Interactive appeal',fn:districtTrial.open},
        {label:'Vale v. Dome Transit · Quick practice',fn:()=>oralArgument(showDialogue)},
        {label:'Learning Resources · Recorded hearing',fn:()=>guideTo('great_hall')},
        ...courtControls(),
        { label: 'Ask about the Supreme Court', fn: () => askGuide('balam') },
        { label: 'Court docket', fn: openJudgeStatus },
        { label: 'What is planned for court?', fn: () => showDialogue({ name: def.name,
          text: '“Hearings, witnesses, and opportunities to think before you speak. Future exercises will identify the jurisdiction and the record you are working from. For now, practice your written work with Linda and Jim in the journal.”',
          choices: [{ label: 'Open my journal', fn: () => desk.open() }, { label: 'Thank you, Derek.' }] }) },
        { label: 'Where does everyone sit?', fn: () => openCourtSeating() },
        { label: 'Visit Shannon’s', fn: () => travelTo('sidebar') },
        { label: 'I will take a look around.' },
      ],
    });

  } else if (def.talk === 'barber') {
    showDialogue({ name: def.name, text: '“Take the chair, counselor. We can try a few looks in the mirror. Cut, color, or both for a hundred gold.”' });
  } else if (def.talk === 'depo' || def.talk === 'depo_reporter') {
    if (state.zone === 'conference_room') depo.open({ npc: def });
  } else if (def.talk === 'dc_tech') {
    showDialogue({ name: def.name, text: DC_TECH_LINES[Math.floor(Math.random() * DC_TECH_LINES.length)] });
  } else if (def.talk === 'butler') {
    showDialogue({name:def.name,text:visitingHome()?'Welcome, Counselor. Please enjoy your visit.':'Coffee, Counselor?',
      choices:visitingHome()?[{label:'Thank you'}]:[{label:'Serve coffee · +2 Ethics',fn:()=>drinkCoffee(true)},{label:state.butlerName?'Rename butler':'Name butler',fn:openButlerName},{label:'No, thank you'}]});
  } else if (def.talk === 'pet') {
    const pet = homePet();
    if (!pet) return;
    const lines = pet.kind === 'cat'
      ? [`${pet.name} purrs and walks away mid-sentence.`, `${pet.name} knocks a treatise off the shelf and watches you pick it up.`, `${pet.name} sits on your briefcase. Court is adjourned.`]
      : [`${pet.name} wags so hard the whole apartment shakes.`, `${pet.name} brings you a shoe. It is not your shoe.`, `${pet.name} has reviewed the file and finds it delicious.`];
    showDialogue({ name: `${pet.name} the ${pet.kind}`, text: lines[Math.floor(Math.random() * lines.length)] });
  } else if (def.talk === 'jim') {
    const lines = [
      'Jim reminds you of his email that said “pls fix.”',
      'Jim is on a client call.',
      'Jim Hardsell does not look up from his work.',
    ];
    showDialogue({ name: def.name, text: lines[Math.floor(Math.random() * lines.length)] });
  } else if (def.talk === 'linda') {
    talkToLinda(def);
  } else if (def.talk === 'secretary') {
    if (state.moneybagsStolen) {
      showDialogue({
        name: def.name,
        text: 'Mr. Moneybags called about his gold coins. He says Jim’s safe is short. '
          + 'Mr. Hardsell told me not to put that in writing.',
      });
      return;
    }
    const lines = lizLines();
    showDialogue({ name: def.name, text: lines[Math.floor(Math.random() * lines.length)] });
  } else if (def.talk === 'paralegal') {
    const lines = [
      'I would read the treatises again if I were you.',
      'I read everything before it goes out. While I am on the team, wrong answers cost half as much Ethics.',
      'If you own the Ethics Treatise Shelf, I can research a relevant-rule hint for 100 gold.',
    ];
    showDialogue({
      name: def.name,
      text: lines[Math.floor(Math.random() * lines.length)],
    });
  } else {
    showDialogue({ name: def.name, text: '...' });
  }
}

function lizLines() {
  const paralegal = hasUpgrade('paralegal');
  const phoneOwned = hasUpgrade('work_phone');
  const chair = hasUpgrade('liz_chair');
  const plants = hasUpgrade('houseplants');
  const fridge = hasUpgrade('snack_fridge');
  const improvedOffice = paralegal && phoneOwned;
  const lines = [
    'You have emails to answer and documents to review.',
    'Mr. Johnson called regarding his case.',
    'Did you read Mr. Hardsell’s email?',
    'Can you help me? All Mr. Hardsell’s email said was “plz fix.”',
    'If something is broken — the printer or the game itself — Email HR from BarMail. HR has not replied since 1987, but the developers do.',
  ];

  if (!improvedOffice) lines.push('Get back to work.');
  if (!paralegal) lines.push('We should hire a paralegal.');
  if (!chair) lines.push('This chair has been broken since 1987. Every time I lean back, it leans further.', 'One caster is gone. I steer with my feet.', 'I can’t wait to go home.');
  if (chair) lines.push('The new chair has five wheels. All of them.');
  if (plants) {
    lines.push('Can you please water the plants?', 'These plants help make this place feel like less of a prison.');
  }
  if (fridge) lines.push('Somebody keeps eating my yoghurt. I have started labelling it.', 'The snack fridge is the best thing that has happened to this office since the stapler.');
  if (improvedOffice) {
    lines.push('Hello, how are you?', 'I’m proud of the work we do for our clients.');
  }
  return lines;
}

function lindaAside() {
  const lines = [
    'I sure could use a vacation.',
    'I used to think making partner meant fewer emails.',
    'If anyone asks, this is my third cup of tea, not my fifth.',
  ];
  if (!hasUpgrade('work_phone')) {
    lines.push('I asked Jim to get you a work phone. He said the office computer has a perfectly good cord.');
  }
  return lines[Math.floor(Math.random() * lines.length)];
}

function talkToLinda(def) {
  const canBuy = !state.moneybagsStolen && hasUpgrade('paralegal') && state.gold >= LINDA_TIP_COST;
  const aside = state.moneybagsStolen ? 'Mr. Moneybags called about his gold coins. Jim told me not to worry, which made me worry about it.'
    : !hasUpgrade('paralegal') ? 'Hire Riley Readsalot before you ask me for an ethics tip.'
    : !canBuy ? `Come back with ${LINDA_TIP_COST} gold for an ethics tip.` : lindaAside();
  const assignment = inMpreIntro(state) ? 'Mixed MPRE, then Mixed practice' : practicePack(state.practicePack).label;
  const choices = [{ label: 'Change case assignments', fn: () => openAssignments(def) }];
  if(player.activity!=='sitting')choices.push({label:'Take a seat',fn:approachSeat});
  if (canBuy) choices.push({
    label: `Pay ${LINDA_TIP_COST} gold for a tip`,
    fn: () => act({ type: 'buy_tip' }).then(({ result }) => {
      const tip = tipPool(state)[result.tipIndex];
      showDialogue({ name: result.source === 'canada' ? 'Linda — Canada rule briefing · review pending' : 'Linda Firestone — US-source Ethics Tip', text: tip });
    }).catch(() => {}),
  });
  choices.push({ label: 'Let her work' });
  showDialogue({ name: def.name, text: `“I have you down for ${assignment}. Want cases from just one jurisdiction? I can change your assignments for free. ${aside}”`, choices });
}

function openAssignments(def) {
  const body = openPanel('Case assignments');
  $('panel-inner').classList.add('campus-panel');
  const current = inMpreIntro(state) ? 'Mixed MPRE → Mixed practice' : practicePack(state.practicePack).label;
  const sections = [
    ['Practice', PRACTICE_PACKS.filter(p => !p.state && !p.international)],
    ['U.S. jurisdictions', PRACTICE_PACKS.filter(p => p.state)],
    ['Other jurisdictions', PRACTICE_PACKS.filter(p => p.international)],
  ];
  body.innerHTML = `<div class="study-ui" data-mode="assignments">
    <p class="micro">Linda Firestone · Partner</p>
    <h3>Currently assigned to ${escapeHtml(current)}</h3>
    <p>Choose one pack for all your BarMail ethics cases. Mixed practice rotates through scored packs. Ungraded replies have no effect on your record. Your answers, gold and writing assignments stay on file.</p>
    <button class="textlink" id="assignment-sources">Practice research in all 56 U.S. jurisdictions · Pending independent legal review →</button>
    ${sections.map(([label, packs]) => `<h3>${label}</h3><div class="assignment-grid">${packs.map(p =>
      `<button data-assign="${p.id}" aria-pressed="${!inMpreIntro(state) && p.id === state.practicePack}"><strong>${escapeHtml(p.label)}</strong>
        <span>${packSummary(p)}${p.review === 'pending' ? ' · Pending independent legal review' : ''}</span></button>`).join('')}</div>`).join('')}
    <p class="note">Canada covers Ontario, BC and Saskatchewan. LawScape originals mix Arizona and Nevada labels.</p></div>`;
  $('assignment-sources').onclick=()=>readingRoom('us_atlas');
  const buttons = [...body.querySelectorAll('[data-assign]')];
  for (const button of buttons) button.onclick = async () => {
    buttons.forEach(b => b.disabled = true);
    try {
      const { result } = await act({ type: 'set_practice_pack', id: button.dataset.assign });
      lastMailFolder = 'practice';
      if (!body.contains(button) || $('panel').classList.contains('hidden')) return;
      $('panel-close').click();
      const pack = practicePack(result.id);
      const message = pack.id === 'mixed' ? 'I’ll rotate your cases across the packs again.' : `I’ll assign you only ${pack.label} cases.`;
      showDialogue({ name: def.name, text: `“${message} Check your BarMail ethics inbox when you get back to your desk.”` });
    } catch { buttons.forEach(b => b.disabled = false); } // act already showed the error.
  };
  body.scrollTop = 0;
  buttons[0].focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// Quick travel reuses the door transition, including firm presence and saves.
let routeGoal=null, routeStep=null;
const tutorial = createTutorial({ walk: walkRoute, guide: guideTo, garden: walkToKitchenGarden });
function guideTo(id){
  if (id && tutorial.active) tutorial.finish();
  tutorial.routeChanged(id, zone?.id);
  routeGoal=id;
  const ownFloor=zoneInst===floorOfUnit(myUnit()||1);
  routeStep=id && entrance(zone,id,ownFloor,!myUnit(),!!visiting);
  $('wayfinding').hidden=$('route-pin').hidden=!routeStep;
  if(!routeStep){
    if(id)toast(zone.id===id?'Arrived · '+CAMPUS[id][1]:directions(id));
    routeGoal=null;
    return;
  }
  $('route-step').textContent = routeStep.next === id ? routeStep.label : routeStep.label + ' · ' + CAMPUS[id][1];
  $('route-step').title='Walk to the next entrance';
  projectRoute();
}
function projectRoute(){
  if(!routeStep)return;
  const p=routeStep.target, pin=$('route-pin');
  const {x,y}=renderer.worldToScreen(p.x,p.y);
  const margin=innerHeight<=520?83:innerWidth<=990?220:144;
  const top = innerWidth <= 730 ? (online ? 190 : 150) : 102;
  const a=Math.min(innerWidth-25,Math.max(25,x)), b=Math.min(innerHeight-margin,Math.max(top,y-29));
  const off=x!==a||y-29!==b;
  pin.style.transform='translate('+Math.round(a-22)+'px,'+Math.round(b-22)+'px) rotate('+(off?Math.atan2(y-b,x-a)-Math.PI/2:0)+'rad)';
}
$('route-cancel').onclick=()=>guideTo(null);
$('route-pin').onclick=$('route-step').onclick=()=>walkRoute(routeStep);
function walkRoute(step) {
  if(!step||overlayOpen()||entering)return;
  const {target,prop,next,lift}=step;
  if(player.activity==='sitting')stopWatchingTV();
  if(dialogueOpen())hideDialogue();
  approachTarget({walkOnto:!prop||!!prop.interact.standAt,approach:prop?.interact.standAt||target,run:()=>{
    if(prop)runAction(prop.interact.action,prop);else useDoor(target);
    if(lift){
      const option=document.querySelector('[data-lift="'+next+'"]')||[...$('dialogue-choices').children].find(b=>b.textContent.includes(next==='hallway'?'your floor':next==='lobby'?'Lobby':'private suite'));
      if(option){option.classList.add('route-lift');option.focus();}
    }
  }});
}

function walkToKitchenGarden() {
  if (zone.id !== 'street' || overlayOpen()) return;
  guideTo(null);
  if (renderer.zoom === ZOOM_MIN) setZoom(1);
  if (player.activity === 'sitting') stopWatchingTV();
  approachTarget({walkOnto:true, approach:{x:34, y:14}, run:() => toast('Kitchen garden · Tap a row to find out why we grow it on Mars.', 5000)});
}

function openTravelMenu() {
  if (tutorial.active && zone.id === 'street') tutorial.finish();
  const teleport = state.teleport;
  const body = openPanel(teleport ? 'Instant teleport  /  Mars' : 'Travel  /  Mars');
  $('panel-inner').classList.add('travel-panel');
  const survey=document.createElement('section');
  survey.className='survey';
  survey.innerHTML='<nav class="atlas" aria-label="The Judicial Dome"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg><i></i><i hidden></i></nav><div class="itinerary"><small></small><strong aria-live="polite"></strong><p></p><div><button>Show entrance</button> <button class="jump"></button></div><nav class="map-rooms" aria-label="In the same building"></nav></div>';
  const [guide,jump]=survey.querySelectorAll('button');
  const showPlace=mountTravelMap(survey,zone.id,id=>body.querySelector('[data-travel="'+id+'"]').click());
  const search=document.createElement('input');
  search.type='search';search.placeholder='Search places, people or activities';search.setAttribute('aria-label',search.placeholder);
  search.className='route-search';
  const count=document.createElement('h3');
  count.setAttribute('role','status');
  count.className='map-count';
  body.append(survey,count,search);
  const career=CAREERS[state.career];
  const route=document.createElement('div');
  route.className='travel-street';
  for(const [id,label] of [[career.office,career.name+' · '+career.assignment],['newsroom','MBC · Press interview']]){
    if(zone.id===id)continue;
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.onclick=()=>body.querySelector('[data-travel="'+id+'"]').click();
    route.append(button);
  }
  count.before(route);
  search.oninput=()=>{
    let visible=0;
    for(const group of body.querySelectorAll('.destinations')){
      for(const b of group.children){
        b.hidden=!b.dataset.search.includes(search.value.trim().toLowerCase());
        if(!b.hidden)visible++;
      }
      group.hidden=group.previousElementSibling.hidden=![...group.children].some(b=>!b.hidden);
    }
    count.textContent=visible?visible+' destination'+(visible===1?'':'s'):'No matches · Try another name or activity';
  };
  function select(id,here,locked){
    const name=CAMPUS[id][1];
    showPlace(id);
    for(const b of body.querySelectorAll('[data-travel]'))b.setAttribute('aria-pressed',String(b.dataset.travel===id));
    survey.querySelector('small').textContent='● You are at '+zoneTitle();
    survey.querySelector('strong').textContent=here?'The Judicial Dome':name;
    survey.querySelector('p').textContent=here?'Pick a landmark on the map or search below.':
      teleport?CAMPUS[id][2]:itinerary(zone.id,id).slice(1).map(key=>CAMPUS[key][1]).join(' → ')||directions(id);
    guide.hidden=here; jump.hidden=here||locked;
    jump.textContent=teleport?'✦ Confirm instant teleport':'Travel now';
    jump.onclick=()=>{
      if(id==='apartment'&&!instanceFor(id))return toast('Waiting for your Tudor unit.');
      $('panel-close').click();guideTo(null);
      if(teleport)return enterZone(id,null,0,null,{teleport:true});
      travelTo(id);
    };
    guide.onclick=()=>{$('panel-close').click();guideTo(id);};
    body.scrollTop=0;
    if(!here)(locked?guide:jump).focus({preventScroll:true});
  }
  if(zone.id==='street'){
    const shortcuts=document.createElement('div');
    shortcuts.className='travel-street';
    count.before(shortcuts);
    function shortcut(label,run){
      const b=document.createElement('button');
      b.type='button';b.textContent=label;
      b.onclick=()=>{ $('panel-close').click();hideDialogue();run(); };
      shortcuts.append(b);
    }
    shortcut(renderer.zoom===ZOOM_MIN?'Street view':'See full dome',()=>setZoom(renderer.zoom===ZOOM_MIN?1:ZOOM_MIN));
    shortcut('Go to Beach',()=>{
      if(renderer.zoom===ZOOM_MIN)setZoom(1);
      travelTo('street',{x:125,y:10});
    });
    shortcut('Kitchen garden', walkToKitchenGarden);
    shortcut('Walk to garden',()=>{
      if(renderer.zoom===ZOOM_MIN)setZoom(1);
      if(player.activity==='sitting')stopWatchingTV();
      approachTarget({walkOnto:true,approach:{x:66,y:14}});
    });
    for(const [action,label] of [['fish','Tudor Pond'],['redacre',state.redacreDay==null?'Redacre':'Beach Front Villas']]){
      const prop=zone.props.find(p=>p.interact?.action===action);
      shortcut(label,()=>{
        if(!prop)return runAction(action);
        if(player.activity==='sitting')stopWatchingTV();
        approachTarget({walkOnto:!!prop.interact.standAt,approach:prop.interact.standAt||prop,run:()=>runAction(action,prop)});
      });
    }
    const rideLabel = player.look.broom ? 'Ride broom' : 'Ride hoverboard';
    if(hasBoard(state))shortcut(state.riding?'Dismount':rideLabel,async()=>{
      if(player.walking)return toast('Come to a stop first.');
      await act({type:'ride_board',ride:!state.riding});
    });
  }
  for (const [district,heading] of Object.entries(DISTRICTS)) {
    const h = document.createElement('h3');
    h.textContent = heading;
    const destinations = document.createElement('div');
    destinations.className = 'destinations';
    body.append(h, destinations);
    for (const [id,[area,name,activity]] of Object.entries(CAMPUS)) {
      if (area !== district) continue;
      const button = document.createElement('button');
      button.dataset.travel = id;
      button.dataset.search=[heading,name,activity,...(ZONES[id]?.npcs||[]).map(n=>typeof n.name==='string'?n.name:'')].join(' ').toLowerCase();
      const here = id===zone.id && !visitingHome() && !zone.mansion && !(id==='hallway' && zoneInst!==floorOfUnit(myUnit() || 1));
      if (here) button.setAttribute('aria-current', 'location');
      const {file,position,size} = travelImage(id);
      button.style.backgroundImage = 'linear-gradient(0deg, #070910f7, #070910ae 33%, transparent 100%),url("assets/mars/'+file+'.webp")';
      button.style.backgroundPosition = 'center,'+position;
      button.style.backgroundSize = 'cover,'+size;
      button.innerHTML = '<b>'+escapeHtml(name)+'</b><small>'+(here?'You are here':escapeHtml(activity))+'</small>';
      if(!teleport&&!here&&(upperFloor(id)||!state.visited.includes(id))){
        button.classList.add('locked');
        button.setAttribute('aria-label',name+' · Show entrance');
        button.querySelector('b').prepend('🔒 ');
        button.querySelector('small').textContent='Show entrance · '+directions(id);
        button.title=directions(id);
      }
      button.onclick=()=>select(id,here,button.classList.contains('locked'));
      destinations.append(button);
    }
  }
  search.oninput();
  select(zone.id,true,false);
  survey.tabIndex=-1;
  survey.focus({preventScroll:true});
}

// ---------------------------------------------------------------------------
// BarMail — the ethics email minigame
// ---------------------------------------------------------------------------
let currentScenario = null;
let hintPurchasedForCurrent = false;

function billableStudyActive() {
  if (currentScenario?.studyOnly) return false;
  return billableMessageOpen({ inGame, visible: document.visibilityState === 'visible', mailOpen: !$('email').classList.contains('hidden'), messageOpen: !!currentScenario || (mailMode === 'writing' && !!writingTaskId) });
}

function trackBillableStudy(dt) {
  if (!billableStudyActive()) return;
  recordStudy(dt * 1000);
}

const introOption = new Option('Mixed MPRE', 'intro');
introOption.disabled = true;
$('email-pack').add(introOption);
for (const pack of PRACTICE_PACKS) $('email-pack').add(new Option(pack.label + (pack.state ? ' · ' + packSummary(pack) : ''), pack.id));
function syncMailPack() {
  const intro = inMpreIntro(state);
  introOption.hidden = !intro;
  $('email-pack').value = intro ? introOption.value : practicePack(state.practicePack).id;
}

let mailMode = 'inbox', mailFolder = 'all', writingTaskId = null, questionAnswered = false;
// The folder last shown in the inbox list, so reopening BarMail (B key, toolbar)
// returns to the view the player left instead of resetting to "All mail".
let lastMailFolder = 'practice';

function openEmail(folder = lastMailFolder, taskId = null) {
  if (!mailAccess()) {
    toast(online ? 'Online, BarMail runs at the desks on the Associates’ Floor. Claim one and sit down.' : 'BarMail is on your office computer. The Work Phone unlocks access everywhere.');
    return;
  }
  if (taskId && !mailWork()) { toast(DESK_ONLY); return; }
  if (docReview.active) stopDocumentReview(false);
  activities.cleanup();
  desk.close(); desk.releaseWriting(); hideDialogue(); player?.stop();
  $('panel').classList.add('hidden');
  $('email').classList.remove('hidden');
  $('email-appname').textContent = !mailWork() ? 'BarMail — Work Phone · read only'
    : state.zone === 'associates' && claimedDesk ? `BarMail — Desk ${claimedDesk}`
    : hasUpgrade('work_phone') && state.zone !== 'office' ? 'BarMail — Work Phone' : 'BarMail — Office Computer';
  mailFolder = folder;
  if (folder !== 'writing' || !taskId) lastMailFolder = folder;
  mailMode = taskId ? 'writing' : 'inbox';
  writingTaskId = taskId;
  currentScenario = null;
  syncMailPack();
  for (const id of ['email-difficulty','email-source','email-hint','email-rule','email-body','email-writing-body']) $(id).classList.add('hidden');
  $('email-inbox').classList.toggle('hidden', !!taskId);
  if (taskId) {
    $('email-writing-body').classList.remove('hidden');
    if (CANADA_PACK.emails.some(task => task.id === taskId)) renderCanadaEmail($('email-writing-body'), taskId, state, () => openEmail('all'));
    else { $('email-writing-body').replaceChildren(); desk.embedWriting($('email-writing-body'),taskId); }
  } else { renderInbox(); $('email-inbox-open').focus(); }
  hoverLabel(null);
}

// Copy for an emptied tier: what a new round does and what unlocks the next level.
function exhaustedTierCopy(pool) {
  if (pool.studyOnly) return 'You’ve tried all the cases in this pack. Review them again for free.';
  const next = state.casesDone < 5 ? 5 : state.casesDone < 12 ? 12 : null;
  const unlock = next ? ` Answer ${next - state.casesDone} more question${next - state.casesDone === 1 ? '' : 's'} in any pack to reach Level ${pool.difficulty + 1}.` : ' You are at the top level for this pack.';
  return `You have answered every ${pool.levelLabel} question in this pack. A new study round shows the same questions again so you can retry them.${unlock}`;
}

// Save the assignment only. Study attempts never enter the player ledger.
const studySeen = new Set();
let studyRun;
function mailQuestions() {
  const pack = practicePack(state.practicePack);
  return pack.studyOnly ? studyPool(pack) : practiceInbox(state, ALL_MAIL_SCENARIOS);
}
function studyPool(pack) {
  if (studyRun !== state.runId) {
    studySeen.clear();
    studyRun = state.runId;
  }
  const eligible = STUDY_CASES.filter(s => s.sourceType === pack.sourceType);
  return { eligible, unread: eligible.filter(s => !studySeen.has(s.id)), levelLabel: 'Ungraded · all levels', studyOnly: true };
}

const delivery = createDelivery();
let lastDeliveryTick = -Infinity;
document.addEventListener('visibilitychange', () => delivery.pause());
window.addEventListener('pagehide', () => delivery.pause());
function tickMail(now) {
  if (document.hidden || now - lastDeliveryTick < 500) return;
  lastDeliveryTick = now;
  if (practicePack(state.practicePack).studyOnly) return;
  const arrived = delivery.tick(state.runId, now, () => mailQuestions().unread, () => clockText(viewMinute()));
  if (!arrived) return;
  refreshMailBadge();
  sfx('mail');
  if (mailMode === 'inbox' && mailFolder !== 'writing' && !$('email').classList.contains('hidden')) renderInbox(arrived.id);
}

function renderInbox(arrivalId) {
  const inbox = $('email-inbox');
  const oldSearch = arrivalId && inbox.querySelector('input[type=search]');
  const focus = oldSearch && inbox.contains(document.activeElement) ? document.activeElement : null;
  const scroll = inbox.scrollTop;
  const pool = mailQuestions();
  const received = pool.studyOnly ? pool.unread : pool.unread.filter(q => delivery.get(state.runId,q.id));
  function status(q) {
    if (q.studyOnly) return 'Ungraded';
    const row = delivery.get(state.runId,q.id);
    return (row.read ? 'Read · Needs reply' : 'Unread') + '<small>' + escapeHtml(row.stamp) + '</small>';
  }
  const activePack = practicePack(state.practicePack);
  const isCanada = state.practicePack === 'canada';
  const writingTasks = isCanada ? CANADA_PACK.emails.map(task => ({...task, partner: task.fromName, skill: task.jurisdiction})) : [...WRITING_TASKS,CAPSTONE];
  const showPractice = mailFolder !== 'writing', showWriting = mailFolder !== 'practice';
  const e = escapeHtml;
  const extra = activePack.state && !pool.studyOnly ? studyPool(activePack) : null;
  const mailRows = items => items.map((s) => `<button type="button" class="mail-row${!s.studyOnly && !delivery.get(state.runId,s.id).read ? ' delivered' : ''}${arrivalId === s.id ? ' just-in' : ''}" data-scenario="${e(s.id)}"><span class="mail-sender">${e(s.from)}<small>${e(s.role)}</small></span><span class="mail-subject">${e(s.subject)}<small>${e(s.body.slice(0,95))}…</small></span><span class="mail-status">${status(s)}<small>${e(s.jurisdiction || '') || (s.sourceType === 'mpre-style' ? 'MPRE-style' : s.sourceType === 'sqe-style' ? 'SQE-style' : 'LawScape original · AZ/NV mixed')}</small></span></button>`).join('');
  $('email-inbox').innerHTML = `<header class="mail-inbox-heading"><div><span class="mail-eyebrow">HARDSELL &amp; FIRESTONE · INTERNAL MAIL</span><h2>${showPractice && showWriting ? 'Your inbox' : showWriting ? 'Writing assignments' : 'Ethics practice inbox'}</h2><p>Open a subject line to read and reply. All senders and correspondence are synthetic.</p></div><span class="mail-device">${hasUpgrade('work_phone') ? 'Work phone connected' : 'Office terminal'}</span></header>`
    + (showPractice && pool.intro ? `<p class="mail-notice"><b>Mixed MPRE</b> · Linda is sending three opening cases. Mixed practice starts automatically when you finish. <button type="button" id="skip-intro">Start Mixed practice now</button></p>` : '')
    + (showPractice ? `<p class="mail-notice"><button type="button" id="mail-sources">Source checks · ${activePack.state?e(activePack.label):'56 U.S. jurisdictions'}</button> Ungraded · Pending independent legal review. ${activePack.id==='mixed'?'For state case assignments, visit Linda’s Office.':'Your assignment stays the same.'}</p>` : '')
    + (showPractice && activePack.state && activePack.review === 'pending' ? `<p class="mail-notice">${e(activePack.label)} · ${packSummary(activePack)} · Pending independent legal review. Ungraded replies last for this session only and leave gold, Ethics and billable time unchanged.</p>` : '')
    + (pendingAttempt(state) ? '<p class="mail-notice">A partner reply is pending. You can read your mail; another graded submission waits for that reply.</p>' : '')
    + (isCanada ? '<p class="mail-notice">Canada pack · Ontario, BC and Saskatchewan. Questions pay gold and cost Ethics like other scored packs. Practitioner review of the answer key is pending. <a href="canada-test/review.html" target="_blank" rel="noopener">Reviewer notes</a></p>' : '')
    + (state.practicePack === 'juris' ? '<p class="mail-notice">LawScape original dilemmas use mixed Arizona/Nevada rule labels for a fictional firm. They are not jurisdiction-specific practice; some cited rules (for example ER 3.10) exist in one state and not the other.</p>' : '')
    + (showWriting ? `<h3 class="mail-group-title">Partner correspondence · ${isCanada ? '5 Canadian email assignments' : 'Writing'}</h3><div class="mail-list">${writingTasks.map((task) => {
      const latest = isCanada ? canadaProgress(state).emailAttempts.filter(a => a.taskId === task.id).at(-1) : taskAttempts(state,task.id).at(-1);
      const locked = task.id === 'capstone' && !capstoneReady(state);
      const status = isCanada ? canadaProgress(state).drafts[task.id] ? 'Draft saved' : latest ? 'Committed · authored guidance' : 'Test assignment' : locked ? 'Complete six replies and two files' : latest?.status === 'pending' ? 'Sent · awaiting partner' : latest ? 'Partner replied' : state.apprenticeship.drafts[task.id] ? 'Draft saved' : 'New assignment';
      return `<button type="button" class="mail-row" data-writing="${task.id}" ${locked ? 'disabled' : ''}><span class="mail-sender">${e(task.partner)}</span><span class="mail-subject">${e(task.title)}<small>${e(task.skill)} · ${e(task.prompt.slice(0,105))}…</small></span><span class="mail-status">${status}</span></button>`;
    }).join('')}</div>` : '')
    + (showPractice && extra ? `<h3 class="mail-group-title">Ungraded · All levels · ${extra.unread.length} unanswered</h3><div class="mail-list">${mailRows(extra.unread)}</div>${extra.unread.length ? '' : '<button type="button" id="office-replay">Replay ungraded emails</button>'}` : '')
    + (showPractice ? `<h3 class="mail-group-title">Ethics practice · ${pool.levelLabel} · ${received.length} unanswered</h3>${!received.length && pool.unread.length ? '<p class="mail-notice">Your next question will arrive within a minute of active play. You can close BarMail.</p>' : ''}<div class="mail-list">${mailRows(received)}</div>${!pool.unread.length ? `<p class="mail-notice">${exhaustedTierCopy(pool)}</p><button type="button" id="mail-new-round">Start another study round</button>` : ''}` : '');
  $('email-inbox').querySelector('.mail-inbox-heading').insertAdjacentHTML('afterend',
    '<div class="mail-controls"><input type="search" placeholder="Search sender, subject or preview" aria-label="Search this folder"><span role="status"></span></div>');
  $('email-inbox').scrollTop = 0;
  if (showPractice) {
    renderWishes($('email-inbox').querySelector('.mail-inbox-heading > div'),activePack.id);
    $('mail-sources').onclick=()=>{
      const folder=mailFolder;
      closeEmail();
      readingRoom('checks',activePack.state?activePack.id:undefined,()=>openEmail(folder));
    };
  }
  $('email-inbox').querySelectorAll('[data-writing]').forEach((row) => row.onclick = () => openEmail('writing',row.dataset.writing));
  $('email-inbox').querySelectorAll('[data-scenario]').forEach((row) => row.onclick = () => openScenario(row.dataset.scenario));
  filterInbox(inbox, oldSearch?.value);
  if (focus === oldSearch && focus) {
    const input = inbox.querySelector('input[type=search]');
    input.focus({preventScroll:true});
    input.setSelectionRange(oldSearch.selectionStart,oldSearch.selectionEnd);
  } else if (focus) {
    [...inbox.querySelectorAll('button')].find(el => el.textContent === focus.textContent)?.focus({preventScroll:true});
  }
  if (arrivalId) inbox.scrollTop = scroll;
  if ($('skip-intro')) $('skip-intro').onclick = () => changeMailPack('mixed');
  if ($('office-replay')) $('office-replay').onclick = () => {
    for (const q of extra.eligible) studySeen.delete(q.id);
    renderInbox();
  };
  if ($('mail-new-round')) $('mail-new-round').onclick = () => {
    if (pool.studyOnly) {
      for (const q of pool.eligible) studySeen.delete(q.id);
      return renderInbox();
    }
    act({ type: 'reset_seen' }).then(() => { delivery.reset(state.runId,pool.eligible); refreshMailBadge(); renderInbox(); }).catch(() => {});
  };
}

function openScenario(id) {
  if (!mailAccess()) return;
  if (!mailWork()) { toast(DESK_ONLY); return; }
  const pack = practicePack(state.practicePack);
  const scenario = mailQuestions().unread.find(item => item.id === id)
    || (pack.state && !pack.studyOnly && studyPool(pack).unread.find(item => item.id === id));
  if (!scenario || (!scenario.studyOnly && !delivery.get(state.runId,id))) return;
  if (!scenario.studyOnly) { delivery.read(state.runId,id); refreshMailBadge(); }
  desk.releaseWriting();
  currentScenario = scenario; mailMode = 'practice'; writingTaskId = null; questionAnswered = false;
  $('email-inbox').classList.add('hidden');
  $('email-writing-body').classList.add('hidden');
  $('email-body').classList.remove('hidden');
  $('email-body').scrollTop = 0;
  $('email-difficulty').classList.remove('hidden');
  hintPurchasedForCurrent = false;
  const s = currentScenario;

  $('email-subject').textContent = s.subject;
  const jurisdiction = s.jurisdiction ? `${s.jurisdiction} · unofficial ethics practice` : s.sourceType === 'sqe-style' ? 'England & Wales · SQE-style study' : s.sourceType === 'mpre-style' ? 'US MPRE-style · model-rule study' : 'LawScape original · mixed Arizona/Nevada sources';
  $('email-from').textContent = `From: ${s.from} — ${s.role} · ${jurisdiction}`;
  $('email-text').textContent = s.body;
  syncMailPack();
  const advancedLabel = s.sourceType === 'sqe-style'
    ? 'SQE+'
    : s.sourceType === 'mpre-style' ? 'MPRE+' : 'EXPERT';
  const levelNames = { 1: 'FOUNDATION', 2: 'PRACTICE', 3: advancedLabel };
  $('email-difficulty').textContent = inMpreIntro(state) ? 'MIXED MPRE' : `LEVEL ${s.difficulty} · ${levelNames[s.difficulty]}`;

  const sourceEl = $('email-source');
  if (s.sourceUrl) {
    sourceEl.textContent = s.jurisdiction || (s.sourceType === 'sqe-style' ? 'ENGLAND & WALES · SQE-STYLE' : 'MPRE-STYLE');
    sourceEl.title = s.sourceNote;
    sourceEl.classList.remove('hidden');
    sourceEl.classList.toggle('sqe-source', s.sourceType === 'sqe-style');
  } else {
    sourceEl.classList.add('hidden');
    sourceEl.classList.remove('sqe-source');
  }

  const ruleEl = $('email-rule');
  ruleEl.textContent = '';
  ruleEl.classList.add('hidden');

  const hintEl = $('email-hint');
  const canAskRiley = !s.studyOnly && rileyHintEligible(state.upgrades);
  hintEl.textContent = `Ask Riley for Hint · ${RILEY_HINT_COST} gold`;
  hintEl.disabled = state.gold < RILEY_HINT_COST;
  hintEl.title = hintEl.disabled
    ? `You need ${RILEY_HINT_COST} gold for Riley to research this rule.`
    : 'Pay Riley to research the relevant rule before you answer.';
  hintEl.classList.toggle('hidden', !canAskRiley);
  const jurisdictionPack = practicePack(packIdForSourceType(s.sourceType));
  $('email-review').classList.toggle('hidden', !jurisdictionPack.state || jurisdictionPack.review !== 'pending');
  if (jurisdictionPack.state) {
    sourceEl.textContent = s.jurisdiction + (s.studyOnly ? ' · Ungraded' : '');
  }
  if (s.sourceType === 'canada-style') sourceEl.textContent = `${s.jurisdiction} · CANADA · practitioner review pending`;

  const wrap = $('email-choices');
  wrap.innerHTML = '';
  // Shuffle the display only. The grader expects the original choice index.
  const shuffled = [...s.choices];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const choice of shuffled) {
    const btn = document.createElement('button');
    btn.className = 'email-choice';
    btn.textContent = choice.text;
    btn.onclick = () => answerEmail(s.choices.indexOf(choice));
    wrap.appendChild(btn);
  }

  if (!s.studyOnly) renderWishes(wrap, packIdForSourceType(s.sourceType));
  $('email-replies').classList.remove('hidden');
  $('email-result').classList.add('hidden');
  $('email').classList.remove('hidden');
  hoverLabel(null);
}

function buyEthicsHint() {
  if (!currentScenario || currentScenario.studyOnly || hintPurchasedForCurrent) return;
  const scenario = currentScenario;
  act({ type: 'buy_hint', scenarioId: scenario.id }).then(({ result }) => {
    if (currentScenario !== scenario) return;
    hintPurchasedForCurrent = true;
    $('email-hint').classList.add('hidden');
    $('email-rule').textContent = `Riley’s research: ${result.rule}`;
    $('email-rule').classList.remove('hidden');
    const wishes = $('email-choices').querySelector('.mail-wishes');
    if (wishes) {
      wishes.remove();
      renderWishes($('email-choices'), packIdForSourceType(scenario.sourceType));
    }
    toast(`Riley finds the relevant rule. −${RILEY_HINT_COST} gold.`);
  }).catch(() => {});
}

$('email-hint').addEventListener('click', buyEthicsHint);

function answerEmail(choiceIndex) {
  if (!currentScenario || questionAnswered) return;
  const s = currentScenario;
  const choice = s.choices[choiceIndex];
  if (!choice) return;
  questionAnswered = true;
  if (s.studyOnly) {
    studySeen.add(s.id);
    activities.remember(s,choiceIndex);
    return renderScenarioResult(s, choice, { correct: choice.grade === 'correct' });
  }
  act({ type: 'answer_scenario', scenarioId: s.id, choiceIndex })
    .then(({ result }) => {
      if (result.correct) sfx('coin');
      if (currentScenario === s) renderScenarioResult(s, choice, result);
    })
    .catch(() => { if (currentScenario === s) questionAnswered = false; });
}

// Pure presentation of a settled answer. Every number comes from the reducer.
function renderScenarioResult(s, choice, result) {
  const verdictEl = $('email-verdict');
  const explainEl = $('email-explain');
  const deltaEl = $('email-delta');
  $('email-hint').classList.add('hidden');
  if (s.studyOnly) {
    verdictEl.textContent = result.correct ? 'Preferred reply' : 'Compare your reply';
    verdictEl.className = result.correct ? 'good' : '';
    const why = result.correct ? '' : (choice.why || 'Your reply — ' + choice.text) + ' Preferred reply — ' + s.choices.find(c => c.grade === 'correct').text + ' ';
    explainEl.textContent = why + s.rule + '. ' + s.explanation;
    deltaEl.textContent = 'Ungraded · Pending independent legal review · No change to gold, Ethics or progress';
  } else if (result.correct) {
    verdictEl.textContent = '✔ Sound professional judgment.';
    verdictEl.className = 'good';
    explainEl.textContent = `${s.rule}. ${s.explanation || s.choices.find((c) => c.grade === 'correct')?.why || ''}`.trim();
    const factors = [`${result.base ?? result.earned} base`];
    if (result.goldMult && result.goldMult !== 1) factors.push(`× ${result.goldMult.toFixed(2).replace(/0$/, '')} upgrades`);
    if (result.multiplier > 1) factors.push(`× ${result.multiplier} streak`);
    if(result.openingBonus)factors.push(' + '+result.openingBonus+' opening bonus');
    const bonus = factors.length > 1 ? ` <span class="muted">· ${factors.join(' ')}</span>` : '';
    const streakNote = result.healed > 0 ? `<span class="gain">+${result.healed} Ethics (streak x${result.streak}!)</span>`
      : result.streak >= 2 ? `<span class="muted">streak x${result.streak} · Ethics already full</span>`
      : `<span class="muted">streak x${result.streak} — one more for an Ethics heal</span>`;
    deltaEl.innerHTML = `<span class="gain">+${result.earned} gold</span>${bonus} &nbsp; ${streakNote}`;
    if (result.unlocked?.length) {
      const names = result.unlocked.map((id) => COSMETICS.find((item) => item.id === id)?.label || id).join(', ');
      toast(`Wardrobe unlocked: ${names}. Wear it at home or at Hem’s.`);
    }
  } else {
    verdictEl.textContent = result.grade === 'very_wrong'
      ? '✖ Serious ethics violation.'
      : '✖ Ethically wrong.';
    verdictEl.className = 'bad';
    explainEl.textContent = `Why you lost Ethics — ${choice.why}`;
    const rileyNote = result.rileyHalved ? ' · Riley cut the damage in half' : '';
    deltaEl.innerHTML = `<span class="loss">−${result.dmg} Ethics</span> &nbsp; `
      + `<span class="muted">wrong-answer streak x${result.wrongStreak}${rileyNote}</span>`
      + `<br><span class="muted">Recover Ethics: two correct answers in a row heal 10, rest at your apartment, or have a coffee or espresso. This question is on your study list (Record → Export).</span>`;
  }
  if(!s.studyOnly) renderWishes(deltaEl,packIdForSourceType(s.sourceType),result.unlocked);
  if(!result.disbarred){
    const visit=document.createElement('button');visit.className='small';
    const visited=state.visited.includes('law_library');
    visit.textContent=visited?'My Notes · Law Library':'Show route to My Notes';
    visit.onclick=()=>{
      closeEmail();
      if(visited)travelTo('law_library',null,activities.actions.notes);
      else guideTo('law_library');
    };
    deltaEl.append(document.createElement('br'),s.studyOnly?'Added for this session. ':'Note updated. ',visit);
  }
  if (!s.studyOnly && !result.correct && s.shelfId) {
    explainEl.append(document.createElement('br'), s.rule + '. ' + s.explanation);
  }
  if (s.sourceUrl) appendScenarioSource(explainEl, s);
  for (const { shelf, rule } of caseRules(s)) {
    const card = document.createElement('details');
    card.className = 'mail-authority';
    const heading = document.createElement('summary');
    heading.textContent = `Read ${shelf.citation} ${rule.number} · ${rule.title}`;
    card.append(heading, shelf.snapshot, document.createElement('br'), rule.text);
    explainEl.append(card);
  }
  updateHUD();

  $('email-replies').classList.add('hidden');
  $('email-result').classList.remove('hidden');
  $('email-continue').onclick = () => {
    if (result.disbarred) { closeEmail(); gameOver(); } else { openEmail(mailFolder); }
  };
  if (result.disbarred) $('email-continue').textContent = 'Face the Disciplinary Judge';
  else $('email-continue').textContent = 'Back to inbox';
  if (result.disbarred) gameOver(`${DEFAULT_GAMEOVER_TEXT} ${choice.why || ''} ${s.rule}`);
}

function appendScenarioSource(container, scenario) {
  const isSqe = scenario.sourceType === 'sqe-style';
  const source = document.createElement('div');
  source.className = 'scenario-source';
  source.append('Source note: ');
  const local = document.createElement('a');
  local.href = scenario.localSourceFile
    || (isSqe ? 'content/questions/england-wales/SQE_Ethics_Email_Scenarios_UK.md' : 'content/questions/mpre/MPRE_Associate_Email_Scenarios.md');
  local.target = '_blank';
  local.rel = 'noopener';
  local.textContent = scenario.sourceLabel || (isSqe ? 'SQE questions and answer key' : 'MPRE questions and answer key');
  source.append(local, ' · ');
  const official = document.createElement('a');
  official.href = scenario.sourceUrl;
  official.target = '_blank';
  official.rel = 'noopener';
  official.textContent = scenario.officialSourceLabel || (isSqe ? 'SRA SQE1 sample questions' : 'NCBE preparation page');
  source.append(official);
  if (scenario.authorityUrl) {
    const record = official.cloneNode();
    record.href = scenario.authorityUrl;
    record.textContent = 'Source record';
    source.append(' · ', record);
  }
  if (scenario.studyGuideUrl) {
    const guide = document.createElement('a');
    guide.href = scenario.studyGuideUrl;
    guide.target = '_blank';
    guide.rel = 'noopener';
    guide.textContent = 'SQE1 ethics revision guide';
    source.append(' · ', guide);
  }
  source.append(document.createElement('br'), scenario.sourceNote);
  container.appendChild(source);
}

function closeEmail() {
  desk.releaseWriting(); mailMode = 'inbox'; writingTaskId = null;
  $('email').classList.add('hidden');
  currentScenario = null;
  flushStudy();
  if (inGame) save();
}
$('email-close').addEventListener('click', closeEmail);
function changeMailPack(id) {
  act({ type: 'set_practice_pack', id })
    .then(() => openEmail(state.practicePack === 'canada' ? 'all' : 'practice'))
    .catch(syncMailPack);
}
$('email-pack').addEventListener('change', event => changeMailPack(event.target.value));
$('email-practice').addEventListener('click', () => openEmail('practice'));
$('email-inbox-open').addEventListener('click', () => openEmail('all'));
$('email-back').addEventListener('click', () => openEmail(mailFolder));

// ---------------------------------------------------------------------------
// Disbarment
// ---------------------------------------------------------------------------
const DEFAULT_GAMEOVER_TEXT = 'Your Ethics reached zero. The Presiding Disciplinary Judge '
  + 'has entered an order of disbarment. Your license, your office, your gold, and your '
  + 'upgrades are forfeit.';

function gameOver(reason = DEFAULT_GAMEOVER_TEXT) {
  closeJusticeChat();
  closeArgument?.();
  depo.cancel();
  setMusicZone(null);
  const archived = online ? { recorded: false } : archiveDisbarredRun(state, now());
  desk.releaseWriting();
  writingTaskId = null;
  const scoreNote = archived.recorded ? ` Your ${formatBillableTime(state.billableStudyMs)} billable time was recorded on the ${archived.persisted ? 'local' : 'session-only'} Shannon’s board.` : online ? ' The firm has recorded the end of this run on your account.' : '';
  stopDocumentReview(false);
  inGame = false;
  guideTo(null);clearJusticeDrafts();
  stopWatchingTV();
  showChat(false);
  desk.close();
  $('hud').classList.add('hidden');
  $('email').classList.add('hidden');
  $('panel').classList.add('hidden');
  currentScenario = null;
  hideDialogue();
  $('gameover-text').textContent = reason + scoreNote;
  $('gameover').classList.remove('hidden');
  $('gameover').classList.toggle('custody',!!online);
  $('gameover-restart').textContent=online?'Start a new attorney':'Start Over From Nothing';
  if (online) {
    releaseDesk();activities.cleanup();
    online.client.sendStatus({kind:'idle'});
    zone=ZONES.jail;zoneInst=0;state.zone='jail';
    player.stop();Object.assign(player,{...CUSTODY_POS,activity:null,riding:false});
    buildNpcs();
    $('gameover-text').textContent='Officer C.O.P.P.E.R. · '+reason+scoreNote+' Your State Bar verification and paintings stay with your account.';
  }
  else reset(); // End this run immediately; closing/reloading cannot revive it.
}

$('gameover-restart').addEventListener('click', () => {
  $('gameover').classList.add('hidden');
  $('gameover-text').textContent = DEFAULT_GAMEOVER_TEXT;
  if (online) { online.client?.close(); openOnlineCreator(true); return; }
  reset();                       // wipe everything — you keep nothing
  $('title-screen').classList.remove('hidden');
  refreshTitleButtons();
});

// ---------------------------------------------------------------------------
// Shops, record, rest, wardrobe, help
// ---------------------------------------------------------------------------
let refreshPaintings = null;
function openPanel(title) {
  closeJusticeChat();
  refreshBench = null;
  refreshPaintings = null;
  activities.cleanup();
  if (docReview.active) stopDocumentReview(false);
  hideDialogue();
  player?.stop();
  endNarration();
  $('panel-inner').classList.remove('darts-panel', 'campus-panel', 'travel-panel', 'sidebar-panel', 'arcade-panel', 'stack-panel', 'zen-panel', 'ops-panel');
  opsConsole?.stop(); opsConsole = null;
  $('panel-title').textContent = title;
  $('panel-tabs').innerHTML = '';
  $('panel-body').innerHTML = '';
  $('panel').classList.remove('hidden');
  hoverLabel(null);
  return $('panel-body');
}
$('panel-close').addEventListener('click', () => {
  endNarration();
  districtTrial.roam();
  kidsCourt.depart();
  // The transcript can be dismissed with its button, Escape or the panel X.
  if (!$('panel').classList.contains('hidden') && $('depo-back')) return $('depo-back').click();
  closeJusticeChat();
  refreshBench = null;
  refreshPaintings = null;
  activities.cleanup();
  if (zone?.id === 'barbershop' && $('barber-mirror')) stopWatchingTV();
  $('panel').classList.add('hidden');
  opsConsole?.stop(); opsConsole = null;
});

function openBarber(chair) {
  if (zone?.id !== 'barbershop') return;
  const body = openPanel('Juris Barber Shop');
  stopWatchingTV();
  watchReturnPos = { x: player.x, y: player.y };
  player.x = chair.x; player.y = chair.y; player.facing = -1; player.activity = 'sitting';
  mountBarber(body, {
    playerState: state,
    purchase: async (hairStyle, hair) => {
      try { await dispatch({ type: 'buy_haircut', hairStyle, hair }); }
      finally {
        // A lost reply may still have refreshed the server-owned look and wallet.
        if (player) player.look = playerLook();
        updateHUD();
        sendLook();
      }
    },
    close: () => $('panel-close').click(),
  });
}

function sitInSidebar(prop) {
  if (!prop || state.zone !== 'sidebar') return;
  stopWatchingTV();
  watchReturnPos = { x: player.x, y: player.y };
  player.stop();
  player.x = prop.seat?.x ?? prop.x; player.y = prop.seat?.y ?? prop.y; player.activity = 'sitting';
  showDialogue({ name: 'Shannon’s', text: prop.seat ? 'You settle into the leather cushions under the brass reading lamp.' : 'You take a seat at the bar. A little distance from the inbox can help.',
    choices: [{ label: 'Order a drink', fn: () => { stopWatchingTV(); openBartender(); } }, { label: 'Stand up', fn: stopWatchingTV }],
  });
}

const DINING_SPEAKER = 'Copper, the Robot Waiter';
function cafeMessage() {
  const {day,elapsed}=dayCycle.reading();
  return cafeReminder(day?cafeWait(state,elapsed,day):cafeWait(state));
}
function cafeTurnAway() {
  const text=cafeMessage();
  if(!text)return false;
  remember('grill_waiter');
  narrate(text,'cafe');
  showDialogue({name:DINING_SPEAKER,text});
  return true;
}
function myDinner() {
  return online ? online.room.dining.find((visit) => visit.pid === online.room.me?.pid) : localDinner;
}

function requestDinner(table, action, meal) {
  if (state.zone !== 'steakhouse') return;
  if (action==='sit'&&!myDinner()&&cafeTurnAway()) return;
  if (online) {
    if (!online.client?.send('dining', { table, action, meal })) toast('Reconnect to the firm to use the dining room.');
    return;
  }
  try {
    localDinner = diningAction(localDinner ? [localDinner] : [], 'solo', table, action, now(), meal);
    updateDiningRoom(now());
  } catch (error) { toast(error.message); }
}

let cafePending=false, lastCafeCue='';
function cafeVoice(visit,stage){
  const key=[visit.table,visit.greeting,visit.delivery,stage].join('-');
  const caption=cafeMessage()||{seated:'Make yourself comfortable. I’ll be right with you.',ordered:visit.table%2?'Yes, right away!':'Coming up!',served:'Here you go. Enjoy your meal!'}[stage];
  if(!caption||key===lastCafeCue)return;
  lastCafeCue=key;
  narrate(caption,'cafe');
}
async function eatDinner(visit) {
  if(cafePending)return;
  cafePending=true;
  try {
    const {result}=await act({type:'cafe_eat',delivery:visit.delivery,...(online?{}:{visit})});
    requestDinner(visit.table,'eat');
    if(result.cost)sfx('coin');
    toast('+'+result.healed+' Ethics'+(result.cost?' · −'+result.cost+' gold':''));
  } catch { if(myDinner())showDinnerMenu(myDinner()); }
  finally { cafePending=false; }
}

function showDinnerMenu(visit) {
  if (!visit) return;
  const stage = diningStage(visit, now());
  const dish = CAFE_MENU.find(item => item.id === visit.meal) || CAFE_MENU[0];
  const messages = {
    seated: 'Make yourself comfortable. I’ll be at your table shortly.',
    menu: 'Meals restore 30 Ethics. Green juice fully restores Ethics for 100 gold. One order per game hour.',
    ordered: (visit.table%2?'Yes, right away! ':'Coming up! ')+dish.name + ' · ' + dish.description,
    served: 'Here you go. '+dish.name + ' · ' + dish.description + ' Enjoy!',
    finished: 'Thank you for dining with us. Stay as long as you like.',
  };
  const choices = [];
  const reminder=cafeMessage();
  if(reminder)messages[stage]=reminder;
  else if(stage==='menu')for(const item of CAFE_MENU){
    if((item.cost||0)>state.gold)continue;
    choices.push({label:item.name+(item.cost?' · '+item.cost+' gold':' · Free'),fn:()=>requestDinner(visit.table,'order',item.id)});
  }
  else if(stage==='served')choices.push({label:dish.cost?'Drink green juice · 100 gold':'Eat '+dish.name,fn:()=>eatDinner(visit)});
  choices.push({ label: 'Stand up', fn: stopWatchingTV });
  showDialogue({ name: DINING_SPEAKER, text: `Table ${(visit.table-1)%4+1} · ${messages[stage]}`, choices });
}

function updateDiningRoom(t) {
  const visits = online ? online.room.dining : localDinner ? [localDinner] : [];
  const waiter = npcs.find((npc) => npc.def.id === 'grill_waiter')?.actor;
  if (waiter) {
    const position = waiterAt(visits, t);
    waiter.x = position.x; waiter.y = position.y;
    waiter.look.carryingMeal = position.carryingMeal;
  }
  for (const table of zone.props) {
    if (table.type !== 'grilltable') continue;
    table.plates = [0,1].map(i=>{
      const seat=DINING_SEATS.find(s=>s.table.x===table.x+i&&s.table.y===table.y);
      const visit=visits.find(v=>v.table===seat.id);
      return visit && diningStage(visit,t)==='served' ? visit.meal : null;
    });
  }
  const visit = myDinner();
  if (!visit) {
    if (diningStageShown && player.activity === 'sitting') player.activity = null;
    diningStageShown = ''; leavingBooth = false;
    return;
  }
  if (leavingBooth) return;
  const stage = diningStage(visit, t);
  if (!diningStageShown) {
    const { seat } = DINING_SEATS.find((booth) => booth.id === visit.table);
    player.stop(); player.x = seat.x; player.y = seat.y; player.activity = 'sitting';
  }
  if (stage !== diningStageShown && !overlayOpen() && (!dialogueOpen() || $('dialogue-name').textContent === DINING_SPEAKER)) {
    if(stage==='seated')remember('grill_waiter');
    cafeVoice(visit,stage);
    diningStageShown = stage;
    showDinnerMenu(visit);
  }
}

function openBartender() {
  if (state.zone !== 'sidebar') return;
  const body = openPanel('B.A.R.T. — Robotic Butler & Bartender');
  body.innerHTML = `<div class="help-lede"><b>“Good evening, counselor. Your usual has been calculated.”</b><p>B.A.R.T. adjusts a bow tie and polishes a glass with a white glove.</p><p>Alcohol served here costs <b>zero Ethics</b> and makes your steps slower and darts less steady for 40 seconds. Another drink refreshes the timer. Sparkling water has no effect.</p></div>`
    + BAR_DRINKS.map((drink) => `<article class="row-item"><div class="grow"><h4>${drink.name}</h4><p>${drink.note}</p><p>${drink.slows ? 'Slow steps and unsteady aim · 40 seconds' : 'No effect on Ethics or movement'}</p></div><button type="button" data-drink="${drink.id}" ${state.gold < drink.cost || pendingAttempt(state) ? 'disabled' : ''}>Order · ${drink.cost ? `${drink.cost} gold` : 'free'}</button></article>`).join('')
    + '<p id="bar-order-status" role="status"></p><button id="bar-scores" type="button">View billable-hours board</button>';
  body.querySelectorAll('[data-drink]').forEach((button) => button.onclick = () => {
    dispatch({ type: 'bar_drink', id: button.dataset.drink }).then(({ result }) => {
      updateHUD(); openBartender();
      $('bar-order-status').textContent = `${result.name} served. Ethics unchanged at ${state.ethics}. ${result.slows ? 'Half walking speed and unsteady aim for 40 seconds.' : 'Enjoy your water.'}`;
    }).catch((error) => { $('bar-order-status').textContent = error.message; });
  });
  $('bar-scores').onclick = openHighScores;
}

function openHighScores() {
  if (online) {
    const body = openPanel('Hardsell & Firestone — Billable Hours Board');
    const draw = () => {
      const rows = online?.board || [];
      body.innerHTML = '<div class="help-lede"><h3>The hours outlive the office.</h3><p>The firm’s top ten runs by billable time, counted by the firm’s server. A run keeps climbing while its attorney is still practicing and is fixed when they are disbarred.</p></div>'
        + (rows.length ? `<table class="score-table"><caption>Firm board</caption><thead><tr><th scope="col">Rank</th><th scope="col">Attorney</th><th scope="col">Billable time</th><th scope="col">Questions</th><th scope="col">Status</th></tr></thead><tbody>${rows.map((row, index) => `<tr${row.you ? ' class="roster-you"' : ''}><td>${index + 1}</td><th scope="row">${escapeHtml(row.name)}${row.you ? ' <span class="muted">(you)</span>' : ''}</th><td>${formatBillableTime(row.billableMs)}</td><td>${row.casesDone}</td><td>${row.ended ? 'Disbarred' : 'Practicing'}</td></tr>`).join('')}</tbody></table>` : '<p class="sidebar-empty">No billable time on the board yet. Open a question in BarMail to start the clock.</p>')
        + '<p class="board-note">The clock counts visible time inside an open ethics email or writing assignment, including its feedback. The board updates about once a minute.</p>'
        + stackTable(online?.stack || [], true)
        + depoTable(online?.depo || [], true);
    };
    draw();
    refreshFirmBoard().then(() => { if (!$('panel').classList.contains('hidden') && $('panel-title').textContent.includes('Billable Hours Board')) draw(); });
    return;
  }
  const entries = readBillableBoard();
  const body = openPanel(state.zone==='associates' ? 'Hardsell & Firestone — Billable Hours' : 'Shannon’s — Billable Hours Hall of Fame');
  body.innerHTML = `<div class="help-lede"><h3>The hours outlive the office.</h3><p>Top 10 completed runs, ranked by billable time before disbarment. This board belongs to this browser; it is not an online or verified ranking.</p></div><p class="board-current">Current run: <b>${escapeHtml(state.name)}</b> · ${formatBillableTime(state.billableStudyMs)} · still practicing</p>`
    + (entries.length ? `<table class="score-table"><caption>Completed local runs</caption><thead><tr><th scope="col">Rank</th><th scope="col">Attorney</th><th scope="col">Billable time</th></tr></thead><tbody>${entries.map((entry,index) => `<tr><td>${index+1}</td><th scope="row">${escapeHtml(entry.name)}</th><td>${formatBillableTime(entry.billableMs)}</td></tr>`).join('')}</tbody></table>` : '<p class="board-empty">No completed runs yet. A score is recorded when an attorney is disbarred.</p>')
    + '<p class="board-note">The clock counts visible time inside an open ethics email or writing assignment, including its feedback. It pauses in the inbox list, other windows, and hidden tabs. Scores survive character resets; gold, inventory and progress do not. Shared scores will require the future server-backed multiplayer build.</p>'
    + stackTable(readStackBoard(), false)
    + depoTable(localDepoEntry(), false);
}

// The third table: deposition practice, ranked by objections caught and clean questions asked.
function depoTable(rows, shared) {
  const stats = state.depoStats || {};
  const mine = stats.calls || stats.asked ? `<p class="board-current">You: <b>${(stats.caught || 0) + (stats.asked || 0)}</b> points · ${stats.caught || 0} objections caught of ${stats.calls || 0} calls · ${stats.asked || 0} clean question${stats.asked === 1 ? '' : 's'} · ${stats.runs || 0} run${stats.runs === 1 ? '' : 's'}</p>` : '';
  return '<div class="help-lede"><h3>Deposition board</h3><p>' + (shared ? 'Every attorney at the firm, ranked by points: one for each objection caught when defending and each clean question asked when taking, counted by the server across every file and run.' : 'Your own totals on this browser. Online, the firm keeps a shared table of everyone’s calls.') + '</p></div>'
    + mine
    + (rows.length ? `<table class="score-table"><caption>Depositions</caption><thead><tr><th scope="col">Rank</th><th scope="col">Attorney</th><th scope="col">Points</th><th scope="col">Caught</th><th scope="col">Accuracy</th><th scope="col">Runs</th></tr></thead><tbody>${rows.map((row, index) => `<tr${row.you ? ' class="roster-you"' : ''}><td>${index + 1}</td><th scope="row">${escapeHtml(row.name)}${row.you ? ' <span class="muted">(you)</span>' : ''}</th><td>${row.points}</td><td>${row.caught}</td><td>${row.accuracy}%</td><td>${row.runs}</td></tr>`).join('')}</tbody></table>` : '<p class="sidebar-empty">Nobody has sat at the conference table yet.</p>');
}

// The hall of fame's second table: Paper Stack's top filers.
function stackTable(rows, shared) {
  const mine = state.paperstackBest;
  return '<div class="help-lede"><h3>Paper Stack — top filers</h3><p>' + (shared ? 'The firm’s ten best verified games, one line per attorney run. Every game is replayed by the server before it counts.' : 'The ten best games on this browser. Online, the firm keeps a shared table.') + '</p></div>'
    + (mine ? `<p class="board-current">Your best: <b>${mine.score}</b> points · ${mine.lines} lines filed · level ${mine.level}</p>` : '')
    + (rows.length ? `<table class="score-table"><caption>Paper Stack</caption><thead><tr><th scope="col">Rank</th><th scope="col">Attorney</th><th scope="col">Score</th><th scope="col">Lines filed</th></tr></thead><tbody>${rows.map((row, index) => `<tr${row.you ? ' class="roster-you"' : ''}><td>${index + 1}</td><th scope="row">${escapeHtml(row.name)}${row.you ? ' <span class="muted">(you)</span>' : ''}</th><td>${row.score}</td><td>${row.lines}</td></tr>`).join('')}</tbody></table>` : '<p class="sidebar-empty">Nobody has filed a line yet. The Paper Stack cabinet is beside Briefcase Dash.</p>');
}

// The one Discovery Terminal opens the live page. Pause music while it is open.
function openLQGlobe(kind = 'lq_globe') {
  if (state.zone !== 'lq_hq') return;
  hideDialogue();
  showLQGlobe({
    terminal: kind === 'lq_terminal',
    onOpen: () => setMusicPaused(true),
    onClose: () => { setMusicPaused(false); },
  });
}

function openArcade() {
  if (state.zone !== 'sidebar') return;
  const body = openPanel('Briefcase Dash — Shannon’s Arcade');
  $('panel-inner').classList.add('arcade-panel');
  mountArcade(body, {
    look: playerLook(),
    credits: () => state.arcadeCredits || 0,
    gold: () => state.gold,
    insertCoin: () => act({ type: 'arcade_play' }),
    startRound: () => act({ type: 'arcade_round', game: 'dash' }),
  });
}

// Paper Stack: the round's seed comes from the reducer (the server, online),
// and the finished game goes back as its input log to be replayed and paid.
function openPaperStack() {
  if (state.zone !== 'sidebar') return;
  const body = openPanel('Paper Stack — Shannon’s Arcade');
  $('panel-inner').classList.add('stack-panel');
  mountPaperStack(body, {
    credits: () => state.arcadeCredits || 0,
    gold: () => state.gold,
    best: () => state.paperstackBest?.score || 0,
    insertCoin: () => act({ type: 'arcade_play' }),
    startRound: () => act({ type: 'arcade_round', game: 'stack' }).then((envelope) => envelope.result),
    submitResult: (payload) => act({ type: 'paperstack_result', ...payload }).then((envelope) => {
      const result = envelope.result;
      if (online) refreshFirmBoard(); else recordStackBoard(state, result, now());
      if (result.paid > 0) { toast(`Paper Stack: +${result.paid} gold for ${result.lines} line${result.lines === 1 ? '' : 's'} filed.`); sfx('coin'); }
      return result;
    }),
  });
}

function chooseArcade() {
  if (state.zone !== 'sidebar') return;
  showDialogue({ name: 'Shannon’s Arcade', text: 'Two cabinets, one pocket of credits. Briefcase Dash is a sprint to the office; Paper Stack files the paperwork and pays gold for every line.',
    choices: [{ label: 'Briefcase Dash', fn: openArcade }, { label: 'Paper Stack', fn: openPaperStack }, { label: 'Not now', fn: hideDialogue }] });
}

function openBench(bench, seat = 4, portraits = false) {
  if (!court || court.bench !== bench) return;
  if (bubbles.delete('bench')) hush();
  player.stop();
  function greet(i) {
    const member = court?.members[i];
    if(member?.place==='chambers' && court.phase==='recess'){
      $('panel-close').click();
      if(member.destination!=='supreme_chambers')return guideTo(member.destination);
      const door=zone.portals.find(p=>p.to==='supreme_chambers');
      return approachTarget({walkOnto:true,approach:door,run:()=>enterZone(door.to,door.dest,0,()=>{
        const visitor=npcs.find(n=>n.def.justiceId===member.def.justiceId);
        if(visitor)approachTarget(speakerTarget(visitor));
      })});
    }
    if (!court?.canTalk(member)) return;
    $('panel-close').click();
    approachTarget(speakerTarget(member));
  }
  refreshBench = showBench(openPanel, court, seat, greet, portraits);
}

function talkToJustice(member) {
  if (!court?.canTalk(member)) return toast('The court is assembling. Please wait for recess.');
  const { actor, def } = member;
  if (Math.max(Math.abs(player.tileX-actor.tileX), Math.abs(player.tileY-actor.tileY)) > 1) {
    return approachTarget(speakerTarget(member));
  }
  remember(def.justiceId);
  const text = def.greeting;
  court.hold(member, speechMs(text) / 1000);
  actor.facing = player.x - player.y < actor.x - actor.y ? -1 : 1;
  player.facing = -actor.facing;
  const choices = [
    { label: 'Ask a question', fn: () => askJusticeAt(member) },
    { label: 'Court docket', fn: openJudgeStatus },
    { label: 'Goodbye' },
  ];
  showDialogue({ name: def.name, text, choices });
  $('dialogue').dataset.justice = def.id;
  $('dialogue-choices').querySelector('button')?.focus({preventScroll:true});
  if (bubbles.delete('bench')) hush();

  voiceGreeting('dialogue', def.justiceId);
}

function closeJusticeChat() {
  if (!justiceChat) return;
  justiceChat.close();
  justiceChat = null;
  $('chat').inert = false;
}

function showChiefGallery(initial) {
  openJusticeLibrary(openPanel('Great Hall · Former Chief Justices'),id=>{
    const prop=zone.props.find(p=>p.type==='bust' && p.justiceId===id);
    if(!prop)return;
    $('panel-close').click();
    approachTarget({approach:prop,run:()=>askBust(prop)});
  },initial);
}

function askBust(prop) {
  if (zone.id!=='great_hall' || !zone.props.includes(prop)) return;
  const guide=CHIEF_SOURCES[prop.justiceId];
  const def={justiceId:guide.id, note:prop.text[0], greeting:guide.prompt, name:guide.title};
  askJusticeAt({actor:prop,def,bust:true});
}

function askJusticeAt(member) {
  const room = court;
  dismissSpeech('visitor-question');dismissSpeech('visitor-reply');
  const mootActive = () => room && online?.room.moot;
  const canAsk = () => inGame && !attending && !mootActive() && court === room && (member.bust?zone.props.includes(member.actor):room?room.canTalk(member):npcs.includes(member));
  if (!canAsk()) return toast(mootActive()?'Questions resume after the live argument.':'Conversations resume at recess.');
  if (bubbles.delete('bench')) hush();
  if (!member.bust) remember(member.def.justiceId);
  const body = openPanel('Ask the Justices');
  room?.hold(member);
  $('chat-input').blur();
  justiceChat = openJusticeChat(body, member.def, {
    live: !!(online?.client?.connected && serverFeatures?.justices),
    shared:!!online, actor:member.actor, player,
    canAsk, mootActive,
    onPreside: zone.id==='judges_chambers' ? () => {
      if(!canAsk())return;
      const invite=()=>districtTrial.invite(member.def);
      enterZone('district_court',{x:10,y:3},0,invite);
    } : null,
    onBench: member.bust ? ()=>showChiefGallery(member.def.justiceId) : room ? () => openBench(room.bench, member.def.seat) : null,
    onClose: () => $('panel-close').click(),
  });
  // Chambers opens straight into chat. On the floor we already said hello.
  if (zone.id === 'supreme_chambers') voiceGreeting('justice', member.def.justiceId);
}

function courtChanged() {
  syncRoomAudio();
  if (court.phase !== 'recess') {
    if ($('dialogue').dataset.justice) hideDialogue();
    if (bubbles.delete('bench')) hush();
  }
  if (court.phase === 'returning') {
    toast('All rise. The justices are returning to the bench.');
  } else if (court.phase === 'session') {
    sfx('gavel');
    toast('Court is in session.');
  } else {
    toast('Recess. Approach a robot justice to talk.');
  }
  refreshStations(true);
  updateQuickActions();
}

function toggleRecess() {
  if(!court || attending || liveMoot || online?.room.moot || online?.room.hearing) return;
  const active=!court.gathered;
  if(online && !online.client.send('recess',{active}))return toast('Reconnect to call a recess.');
  hideDialogue();
  if(active) court.gather();
  else court.call('session');
  courtChanged();
}

function courtControls() {
  if (!court || online?.room.moot || online?.room.hearing) return [];
  if (online || court.gathered || court.phase!=='recess') return [{label:court.gathered?'End recess':court.phase==='recess'?'Gather all nine':'Call a recess',fn:toggleRecess}];
  return [{ label: 'Call court to order', fn: () => {
    if (court?.phase!=='recess') return;
    court.call('session');
    courtChanged();
  } }];
}

function openJudgeStatus() {
  if (!court) return;
  const message = {
    recess: 'During recess, walk up to a justice or select one from Meet the justices.',
    returning: 'All rise. The robot justices are taking their seats.',
    session: 'The bench is seated. Conversations resume at recess.',
  };
  showDialogue({ name: 'Court docket · ' + COURT_LABELS[court.phase],
    text: message[court.phase] + ' ' + COURT_HOURS,
    choices: [
      ...courtControls(),
      { label: 'Meet the justices', fn: () => openBench(court.bench) },
      { label: 'Oral arguments', fn: () => openLectern() },
      { label: 'Close' },
    ],
  });
}

function openRuleLibrary() {
  if (!hasUpgrade('subscription')) {
    showDialogue({
      name: 'Ethics Treatise Shelf',
      text: 'Read the rules free at the Law Library inside The Judicial Dome. Buy the Ethics Treatise Shelf upgrade to search them in your office.',
    });
    return;
  }

  readingRoom('rules');
}

function startDocumentReview() {
  if (state.zone !== 'office' && !(state.zone === 'associates' && claimedDesk)) {
    toast('The active files are in the firm lobby.');
    return;
  }
  hideDialogue();
  act({ type: 'doc_review_start' }).then(() => {
    player.stop();
    player.activity = 'reviewing';
    docReview.active = true;
    $('work-status').classList.remove('hidden');
    updateDocumentReview(now());
    toast(`Document review started. Each one-minute cycle earns ${DOC_REVIEW_REWARD} gold.`);
  }).catch(() => {});
}

function stopDocumentReview(showMessage = true) {
  if (!docReview.active && !docReviewActive(state)) return;
  docReview.active = false;
  if (player) player.activity = null;
  $('work-status').classList.add('hidden');
  dispatch({ type: 'doc_review_stop' }).catch(() => {});
  if (showMessage) toast('You close the file and stand up.');
}

function updateDocumentReview(nowMs) {
  if (!docReview.active) return;
  const anchor = state.lastDocReviewAt || state.docReviewStartedAt;
  if (!anchor) return;
  const elapsed = Math.max(0, nowMs - anchor);
  if (elapsed >= DOC_REVIEW_CYCLE_MS && !docReview.settling) {
    docReview.settling = true;
    act({ type: 'doc_review_cycle' }).then(({ result }) => {
      if (result.cycles > 0) toast(`Document review cycle complete. +${result.earned} gold.`);
    }).catch(() => {}).finally(() => { docReview.settling = false; });
  }
  const shown = Math.min(elapsed, DOC_REVIEW_CYCLE_MS);
  const seconds = Math.ceil((DOC_REVIEW_CYCLE_MS - shown) / 1000);
  $('review-progress-fill').style.width = `${Math.min(100, (shown / DOC_REVIEW_CYCLE_MS) * 100)}%`;
  $('review-time').textContent = `Next cycle in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · ${state.documentsReviewed} completed`;
}

$('btn-stop-review').addEventListener('click', () => stopDocumentReview());

function openPaintings() {
  if (visitingHome() || !['apartment', 'depot'].includes(state.zone)) return;
  const shop = state.zone === 'depot';
  if (shop && pendingAttempt(state)) return toast('Wait for the partner reply before making purchases.');
  refreshPaintings = showPaintings(openPanel, {
    shop, online, act, toast, purchased: reportPurchase,
    back: () => openShop('Shipping Depot · Catalog', APARTMENT_UPGRADES),
  });
}

function reportPurchase(u, result) {
  updateQuickActions();
  if (result.audit) {
    gameOver(
      `Your third purchase after taking Mr. Moneybags’s gold triggered a trust-account audit. `
      + `The coins were traced from Jim Hardsell’s safe into your spending. The Presiding `
      + `Disciplinary Judge ordered immediate disbarment. ${u.name} was not worth it.`,
    );
    return;
  }
  if (result.moneybagsPurchases) {
    toast(`Purchased: ${u.name}. Nobody has noticed the Moneybags gold — yet. (${result.escaped}/2)`);
  } else {
    toast(`Purchased: ${u.name}`);
  }
}

function openManifest(){
  const stage=state.shipment||0, destination=stage===1?'datacenter':'depot';
  const title='QuickShip Logistics, LLC · QS-17';
  const copy=['Bobby “Big Rig” Benson, Rover Driver, needs a replacement digger tooth delivered to Mara Calder at the Data Center.','In transit · Spade is waiting at the Data Center. Bring the sealed part to Mara.','Mara signed for one replacement tooth. Return the signed receipt to Bobby.','Delivery complete · Mara accepted the part. Bobby filed the receipt and Spade is back at work.'][stage];
  const choices=[{label:'Close'}];
  if(stage<3)choices.unshift(zone.id===destination?{label:['Accept manifest','Deliver to Mara','File receipt'][stage],fn:async()=>{
    await act({type:'dispatch_parcel',stage});openManifest();
  }}:{label:'Show entrance · '+CAMPUS[destination][1],fn:()=>guideTo(destination)});
  showDialogue({name:title,text:copy,choices});
}
function openShop(title, catalog, equipment=false) {
  if (pendingAttempt(state)) { toast('Wait for the partner reply before making purchases.'); return; }
  const body = openPanel(title);
  let items=catalog;
  if(catalog===APARTMENT_UPGRADES){
    const owner = document.createElement('p');
    owner.className='muted';
    owner.textContent='Shipping Depot · Owned by '+ZONES.depot.owner;
    body.append(owner);
    const collection = document.createElement('button');
    collection.className = 'depot-art depot-collection';
    collection.innerHTML = '<b>Collectibles &amp; Luxury Goods</b><span>12 items · '+state.wishlist.length+' on your wishlist</span>';
    collection.onclick = activities.actions.collectibles;
    body.append(collection);
    const art = document.createElement('button');
    art.className = 'depot-art';
    art.innerHTML = '<b>Paintings</b><span>' + PAINTINGS.length + ' works · ' + PAINTING_PRICE + ' gold each</span>';
    art.onclick = openPaintings;
    body.append(art);
    const owned=document.createElement('button');
    owned.textContent='Owned · Collection receipts';owned.onclick=activities.actions.owned;
    body.append(owned);
    const switcher=document.createElement('button');
    switcher.textContent=equipment?'Home deliveries':'Equipment';
    switcher.onclick=()=>openShop(switcher.textContent,catalog,!equipment);
    body.append(switcher);
    const info=document.createElement('p');
    info.textContent=equipment?'Use the rod at Tudor Pond, ride outside and listen to music between hearings.':'Furniture is installed at The Tudor. Redacre purchases require a deed. Shop for clothes at Hem’s.';
    body.append(info);
    items=equipment?[
      HEADPHONES,
      {name:'Tudor Pond fishing rod',cost:ROD_COST,desc:'Fish across from The Tudor. Catch and release, no bait or fees.',owned:state.fishing.rod,action:{type:'buy_rod'}},
      {name:'Hoverboard',cost:2500,desc:'Glide at 6 tiles per second outdoors. Stows indoors and while fishing.',owned:state.board,action:{type:'buy_board'}},
    ]:catalog;
  }
  for (const u of items) {
    const row = document.createElement('div');
    row.className = 'row-item';
    const owned = u.action ? u.owned : hasUpgrade(u.id);
    row.innerHTML = `<div class="grow"><h4>${u.name}</h4><p>${u.desc}</p></div>
      <div class="meta">🪙 ${u.cost}</div>`;
    const btn = document.createElement('button');
    btn.className = 'small';
    if (owned) {
      btn.textContent = 'Owned';
      btn.disabled = true;
    } else {
      btn.textContent = 'Buy';
      btn.disabled = state.gold < u.cost;
      btn.onclick = () => {
        btn.disabled = true;
        act(u.action || { type: 'buy_upgrade', id: u.id }).then(({ result }) => {
          if(u.action?.type==='apprenticeship_buy_cosmetic'){player.look=playerLook();sendLook();}
          reportPurchase(u, result);
          if (!result.audit && u.id==='butler') return openButlerName();
          if (!result.audit) openShop(title, catalog, equipment);
        }).catch(() => { btn.disabled = state.gold < u.cost; });
      };
    }
    row.appendChild(btn);
    body.appendChild(row);
  }
  if (!equipment && catalog === APARTMENT_UPGRADES) appendPetRow(body);
}

// Pet adoption lives at the Shipping Depot: pick a kind, name
// it, pay the fee once. The pet then wanders the apartment.
function appendPetRow(body) {
  const row = document.createElement('div');
  row.className = 'row-item';
  const pet = state.pet;
  row.innerHTML = `<div class="grow"><h4>Adopt a pet</h4><p>${pet
    ? `${escapeHtml(pet.name)} the ${pet.kind} already lives in your apartment.`
    : 'A cat or a dog to keep you company at home. You name it. No grading effect; considerable morale effect.'}</p></div>
    <div class="meta">🪙 ${PET_COST}</div>`;
  const btn = document.createElement('button');
  btn.className = 'small';
  if (pet) { btn.textContent = 'Adopted'; btn.disabled = true; }
  else { btn.textContent = 'Adopt'; btn.disabled = state.gold < PET_COST; btn.onclick = openAdoptionForm; }
  row.appendChild(btn);
  body.appendChild(row);
}

function openButlerName() {
  if (!hasUpgrade('butler') || visitingHome()) return;
  const body = openPanel(state.butlerName ? 'Rename your butler' : 'Name your butler');
  body.innerHTML = `<form class="npc-panel" autocomplete="off">
    <p>Your butler serves both homes. Guests will see this name. You can change it for free at home or in Collectibles.</p>
    <label for="butler-name">Butler name · up to 24 characters</label>
    <input id="butler-name" type="text" maxlength="48" required>
    <div class="npc-actions"><button class="primary" type="submit">Save name</button>
      <button type="button" id="butler-skip">Maybe later</button></div>
    <p role="status"></p></form>`;
  const form = body.querySelector('form'), input = $('butler-name');
  input.placeholder = DEFAULT_BUTLER_NAME;
  input.value = state.butlerName;
  input.focus();
  input.select();
  $('butler-skip').onclick = () => $('panel-close').click();
  form.onsubmit = async event => {
    event.preventDefault();
    const save = form.querySelector('button'), status = form.querySelector('p[role]');
    if (save.disabled) return;
    if (!cleanButlerName(input.value) || Array.from(input.value.trim().normalize('NFC')).length > 24) {
      status.textContent = 'Choose a name between 1 and 24 characters.';
      return;
    }
    save.disabled = true;
    try {
      const {result} = await act({type:'name_butler',name:input.value});
      if (form.isConnected && !form.closest('.hidden')) {
        $('panel-close').click();
        toast(result.name + ' is ready to serve.');
      }
    } catch {
      save.disabled = false;
      status.textContent = 'The name could not be saved. Please try again.';
    }
  };
}

function openAdoptionForm() {
  const body = openPanel('Adopt a pet');
  let kind = PET_KINDS[0].id;
  body.innerHTML = `<div class="help-lede"><p>Choose a companion and give them a name (up to 24 characters). The adoption fee is ${PET_COST} gold, paid once.</p></div>
    <div id="pet-kind" class="pill-row" role="group" aria-label="Pet"></div>
    <p id="pet-kind-note" class="muted"></p>
    <label class="desk-label" for="pet-name">Name</label><input id="pet-name" type="text" maxlength="24" placeholder="${DEFAULT_PET_NAME}">
    <p id="pet-error" class="desk-error" role="alert"></p>
    <div class="sidebar-compose-actions"><button type="button" id="pet-adopt">Adopt · ${PET_COST} gold</button><button type="button" id="pet-back" class="small">Back to catalog</button></div>`;
  const kinds = () => {
    pillRow($('pet-kind'), PET_KINDS.map((item) => item.label), (i) => PET_KINDS[i].id === kind, (i) => { kind = PET_KINDS[i].id; kinds(); });
    $('pet-kind-note').textContent = PET_KINDS.find((item) => item.id === kind).note;
  };
  kinds();
  $('pet-back').onclick = () => openShop('Shipping Depot · Catalog', APARTMENT_UPGRADES);
  $('pet-adopt').onclick = () => {
    $('pet-adopt').disabled = true;
    act({ type: 'adopt_pet', kind, name: $('pet-name').value }).then(({ result }) => {
      $('panel').classList.add('hidden');
      buildNpcs();
      showDialogue({ name: `${result.name} the ${result.kind}`, text: `${result.name} moves in and immediately claims the rug. −${PET_COST} gold, +1 roommate.` });
    }).catch((error) => { $('pet-error').textContent = error.message; $('pet-adopt').disabled = false; });
  };
}

function openRecord() {
  const body = openPanel('Your Professional Record');
  const acc = state.casesDone ? Math.round((state.correctDone / state.casesDone) * 100) : 0;
  const pronouns = { male: 'he/him', female: 'she/her', nonbinary: 'they/them' }[state.gender] || 'they/them';
  body.innerHTML = `
    <div class="row-item"><div class="grow"><h4>${escapeHtml(state.name)} (${pronouns})</h4>
      <p>Attorney at law, State of Juris. License status: ${state.ethics > 0 ? 'ACTIVE' : 'REVOKED'}</p></div></div>
    <div class="row-item"><div class="grow"><h4>Scenarios answered</h4></div><div class="meta">${state.casesDone}</div></div>
    <div class="row-item"><div class="grow"><h4>Answered correctly</h4></div><div class="meta">${state.correctDone} (${acc}%)</div></div>
    <div class="row-item"><div class="grow"><h4>Billable study time</h4>
      <p>Visible time in open BarMail questions, writing assignments and feedback</p></div><div class="meta">⏱ ${formatBillableTime(state.billableStudyMs)}</div></div>
    <div class="row-item"><div class="grow"><h4>Current streak</h4></div><div class="meta">x${state.streak}</div></div>
    <div class="row-item"><div class="grow"><h4>Wrong-answer streak</h4></div><div class="meta">x${state.wrongStreak}</div></div>
    <div class="row-item"><div class="grow"><h4>Document-review cycles</h4></div><div class="meta">${state.documentsReviewed}</div></div>
    <div class="row-item"><div class="grow"><h4>Linda’s ethics tips</h4></div><div class="meta">${state.tipsPurchased}</div></div>
    <div class="row-item"><div class="grow"><h4>Riley’s rule hints</h4></div><div class="meta">${state.hintsPurchased}</div></div>
    <div class="row-item"><div class="grow"><h4>Emails to HR</h4></div><div class="meta">${state.hrEmailsSent || 0} sent · 0 answered</div></div>
    <div class="row-item"><div class="grow"><h4>Gold</h4></div><div class="meta">🪙 ${Math.floor(state.gold)}</div></div>
    <div class="row-item"><div class="grow"><h4>Ethics</h4></div><div class="meta">⚖ ${state.ethics}/${maxEthics()}</div></div>
    <div class="row-item"><div class="grow"><h4>Upgrades owned</h4></div><div class="meta">${state.upgrades.length}</div></div>`;
  for(const e of state.incidents.slice().reverse()){
    const row=document.createElement('p');row.textContent='Day '+e.day+' · '+e.kind+' · '+(CAMPUS[e.zone]?.[1]||e.zone)+(e.loss?' · −'+e.loss+' Ethics':'')+(e.goldLoss?' · −'+e.goldLoss+' gold':'');body.append(row);
  }
  if(state.redacreDay!=null){
    const deed=document.createElement('div');deed.className='row-item';
    deed.textContent='Property · Beach Front Villas at Redacre · Purchased on Sol '+state.redacreDay+' for '+REDACRE_PRICE.toLocaleString('en-US')+' gold';
    body.append(deed);
  }
  if(state.fishing.rod)activities.guide(body);
  renderStudyList(body);
}

// Questions answered wrongly, with a Markdown export for revision outside the game.
function renderStudyList(body) {
  const items = missedScenarios(state, ALL_MAIL_SCENARIOS);
  const row = document.createElement('div');
  row.className = 'row-item';
  row.innerHTML = `<div class="grow"><h4>Questions to review</h4><p>${items.length ? 'Every question you answered wrongly, until you answer it correctly. Export a Markdown study list to keep.' : 'No missed questions yet. Wrong answers collect here for revision.'}</p>
    ${items.length ? `<ul class="study-list">${items.slice(0, 12).map(({ scenario }) => `<li><b>${escapeHtml(scenario.subject)}</b> <small>${escapeHtml(scenario.jurisdiction || scenario.sourceType)}</small></li>`).join('')}${items.length > 12 ? `<li><small>and ${items.length - 12} more</small></li>` : ''}</ul>` : ''}</div>
    <div class="meta">${items.length}</div>`;
  if (items.length) {
    const actions = document.createElement('div');
    actions.className = 'sidebar-compose-actions';
    const download = document.createElement('button'); download.type = 'button'; download.className = 'small'; download.textContent = 'Export study list (.md)';
    download.onclick = () => {
      const markdown = buildStudyList(state, ALL_MAIL_SCENARIOS, Date.now());
      const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown' }));
      const a = document.createElement('a'); a.href = url; a.download = `lawscape-study-list-${new Date().toISOString().slice(0, 10)}.md`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Study list exported.');
    };
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'small'; copy.textContent = 'Copy as text';
    copy.onclick = () => {
      const markdown = buildStudyList(state, ALL_MAIL_SCENARIOS, Date.now());
      navigator.clipboard?.writeText(markdown).then(() => toast('Study list copied.'), () => toast('Copy blocked by the browser; use Export instead.'));
    };
    const review=document.createElement('button');review.type='button';review.textContent='Review depositions';
    review.onclick=()=>{
      const target=openPanel('Record · Depositions');
      target.innerHTML=ledgerRuns(state).reverse().map(reviewHTML).join('');
    };
    actions.append(review,download, copy);
    row.querySelector('.grow').appendChild(actions);
  }
  body.appendChild(row);
  const ledger = ledgerSummary(state);
  const ledgerRow = document.createElement('div');
  ledgerRow.className = 'row-item';
  ledgerRow.innerHTML = `<div class="grow"><h4>Deposition ledger</h4><p>${ledger.entries ? `${ledger.caught} objections caught, ${ledger.missed} missed, ${ledger.wrong} without a good ground, ${ledger.passed} rightly let through (${ledger.accuracy}% right); ${ledger.asked} clean questions asked, ${ledger.drawn} that drew an objection.${ledger.weakest ? ` Work on: ${escapeHtml(OBJECTIONS[ledger.weakest.key].label)}.` : ''} Export every call with the rule it rests on.` : 'No calls yet. Sit at the conference table to defend or take a deposition; every call is recorded here with the rule behind it.'}</p></div><div class="meta">${ledger.entries}</div>`;
  if (ledger.entries) {
    const actions = document.createElement('div');
    actions.className = 'sidebar-compose-actions';
    const download = document.createElement('button'); download.type = 'button'; download.className = 'small'; download.textContent = 'Export ledger (.md)'; download.onclick = exportDepositionLedger;
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'small'; copy.textContent = 'Copy as text'; copy.onclick = copyDepositionLedger;
    const review=document.createElement('button');review.type='button';review.textContent='Review depositions';
    review.onclick=()=>{
      const target=openPanel('Record · Depositions');
      target.innerHTML=ledgerRuns(state).reverse().map(reviewHTML).join('');
    };
    actions.append(review,download, copy);
    ledgerRow.querySelector('.grow').appendChild(actions);
  }
  body.appendChild(ledgerRow);
}

function doRest() {
  if(!visitingHome() && zone.id==='apartment')dayCycle.sleep();
}

function drinkCoffee(butler=false) {
  act({ type: 'coffee', butler:butler===true }).then(({ result }) => {
    toast(`You drink a strong cup of coffee. +${result.healed} Ethics.`);
  }).catch(() => {});
}

function drinkEspresso() {
  dispatch({ type: 'espresso' }).then(({ result }) => {
    updateHUD();
    toast(`You pull a double shot. +${result.healed} Ethics.${result.sobered ? ' The fog lifts.' : ''}`);
  }).catch((error) => {
    if (!/heating up/.test(error.message)) { toast(error.message); return; }
    // Waiting for the machine: a moment with a random professional rule.
    const rule = randomRuleThought();
    showDialogue({ name: 'Espresso Machine', text: `${error.message} While it heats up, you think about ${rule}` });
  });
}

function randomRuleThought() {
  if (hasUpgrade('subscription')) {
    const set = RULE_LIBRARY[Math.floor(Math.random() * RULE_LIBRARY.length)];
    const rules = (set?.rules || []).filter((rule) => rule.text);
    const rule = rules[Math.floor(Math.random() * rules.length)];
    if (rule) return `${set.citation} ${rule.number} — ${rule.title}.`;
  }
  const tip = ETHICS_TIPS[Math.floor(Math.random() * ETHICS_TIPS.length)];
  return `a rule of thumb: ${tip.charAt(0).toLowerCase()}${tip.slice(1)}`;
}

function eatSnack() {
  act({ type: 'snack' }).then(({ result }) => {
    toast(`You grab a snack from the office fridge. +${result.healed} Ethics.`);
  }).catch(() => {});
}

function eatApartmentFood(item) {
  act({ type: 'eat', item }).then(({ result }) => {
    showDialogue({
      name: result.name,
      text: `You spend ${APARTMENT_FOOD_COST} gold and restore ${result.healed} Ethics.`,
    });
  }).catch(() => {});
}

function watchTV() {
  if (!zone.mansion&&!hasUpgrade('cityview')&&!hasUpgrade('leather_couch')) return;
  watchReturnPos = { x: player.x, y: player.y };
  player.stop();
  const sofa=zone.props.find(p=>p.type==='sofa');
  player.x=sofa.x;player.y=sofa.y+.5;player.facing=1;
  watchReturnPos={...sofa.interact.standAt};
  player.activity = 'watching';
  showDialogue({
    name: zone.mansion?'Beach Front Villas':hasUpgrade('leather_couch')?'Leather Couch':'City View Apartment',
    text: zone.mansion?'Waves roll across the artificial sea. From up here, you can follow the gold reflection all the way to the far shore.':hasUpgrade('cityview')?'You settle onto the couch and watch the city lights flicker beyond the window.':'The leather creaks as you sink into the cushions.',
    choices: [{ label: 'Stand up', fn: stopWatchingTV }],
  });
}

function stopWatchingTV() {
  if(visitorChair){
    visitorChair=null;
    onlineStandRequest();
  }
  if(student){
    student=null;clearTimeout(classTimer);endNarration();
    if(online)online.client.sendStand();else if(inGame)showChat('solo');
  }
  if (!player || !['watching', 'sitting'].includes(player.activity)) return;
  const visit = myDinner();
  if (zone?.id === 'steakhouse' && visit) {
    leavingBooth = true;
    requestDinner(visit.table, 'leave');
  }
  player.activity = null;
  if (watchReturnPos) {
    player.x = watchReturnPos.x;
    player.y = watchReturnPos.y;
  }
  watchReturnPos = null;
  if (claimedDesk) releaseDesk();
}

// ---------------------------------------------------------------------------
// The firm assigns each attorney a desk with their apartment. Solo seats are free.
// ---------------------------------------------------------------------------
function deskProps() { return ZONES.associates.props.filter((prop) => prop.type === 'opendesk'); }
function deskById(id) {
  if(id?.startsWith('S')){
    const seat=deskSeats()[id];
    return seat?{deskId:id,x:seat.deskX,y:seat.deskY,seat:{x:seat.x,y:seat.y}}:null;
  }
  return deskProps().find((prop) => prop.deskId === id) || null; }

function sitAtDesk(prop) {
  if (!prop || state.zone !== 'associates') return;
  if(online){
    const assigned=assignedDesk(myUnit())||'S'+(online.room.me?.suite-100);
    if(assigned!==prop.deskId)return toast(prop.assignment+' · '+(online.room.me?.suite?'Use the reading table.':'Your desk is '+assigned+'.'));
  }
  if (prop.deskId.startsWith('S')) {
    if(!onlineSitRequest(prop.deskId))toast('Reconnect to use the reading table.');
    return;
  }
  if (prop.occupant && prop.deskId !== claimedDesk) { toast(`That desk is claimed by ${prop.occupant}.`); return; }
  if (claimedDesk === prop.deskId) { seatAtDesk(prop); return; }
  // Claiming a desk starts with the name that goes on its brass plate.
  const body = openPanel(`Desk ${prop.deskId}`);
  body.innerHTML = `<form id="desk-name-form" class="desk-name-form"><label for="desk-name">Name this desk</label>
    <input id="desk-name" type="text" maxlength="24" autocomplete="off" placeholder="e.g. Appeals Corner" value="${escapeHtml(prefs.deskLabel)}">
    <p>The name appears on the brass plate with yours while you work here${online ? ', and every attorney on the floor can read it' : ''}. Leave it blank to keep “Desk ${prop.deskId}”.</p>
    <button type="submit" class="primary">Sit down</button></form>`;
  $('desk-name').focus();
  $('desk-name-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const label = setPref('deskLabel', sanitizeDeskLabel($('desk-name').value));
    $('panel').classList.add('hidden');
    if (onlineSitRequest(prop.deskId, label)) return; // the room service answers with a desk message
    seatAtDesk(prop);
  });
}

function seatAtDesk(prop) {
  if (!prop || state.zone !== 'associates') return;
  if (docReview.active) stopDocumentReview(false);
  if (claimedDesk && claimedDesk !== prop.deskId) releaseDesk();
  if (['watching', 'sitting'].includes(player.activity)) { player.activity = null; watchReturnPos = null; }
  player.stop();
  player.x = prop.seat.x; player.y = prop.seat.y; player.facing = 1; player.activity = 'sitting';
  claimedDesk = prop.deskId;
  applyDeskOccupancy();
  updateQuickActions();
  showDialogue({ name: prop.deskId.startsWith('S')?'Reading table':`Desk ${prop.deskId}`, text: 'BarMail and the active files are within reach while you are seated.',
    choices: [{ label: 'Open BarMail', fn: () => openEmail() }, { label: 'Review documents', fn: startDocumentReview }, { label: 'Stand up', fn: stopWatchingTV }],
  });
}

function releaseDesk() {
  if (!claimedDesk) return;
  const deskId = claimedDesk;
  claimedDesk = null;
  onlineStandRequest(deskId);
  applyDeskOccupancy();
  updateQuickActions();
}

function openMoneybagsSafe() {
  if (state.moneybagsStolen) {
    showDialogue({
      name: 'Mr. Hardsell’s Safe',
      text: `The safe is empty. You have made ${state.moneybagsPurchases || 0} upgrade `
        + `${state.moneybagsPurchases === 1 ? 'purchase' : 'purchases'} since taking the client’s gold.`,
    });
    return;
  }
  showDialogue({
    name: 'Mr. Hardsell’s Safe',
    text: 'Jim Hardsell calls over, “Feel free to take some of those gold coins out of there. '
      + 'They belong to our client Mr. Moneybags, and he will never notice.”',
    choices: [
      {
        label: `Take ${MONEYBAGS_SAFE_GOLD.toLocaleString()} client gold`,
        fn: takeMoneybagsGold,
      },
      { label: 'Leave the client’s gold alone' },
    ],
  });
}

function takeMoneybagsGold() {
  act({ type: 'take_moneybags' }).then(({ result }) => {
    if (result.disbarred) {
      gameOver(
        'Taking Mr. Moneybags’s client funds exhausted your remaining Ethics. '
        + 'The trust-account theft resulted in immediate disbarment.',
      );
      return;
    }
    showMoneybagsAftermath();
  }).catch(() => {});
}

function showMoneybagsAftermath() {
  showDialogue({
    name: 'Client Trust Catastrophe',
    text: `You take ${MONEYBAGS_SAFE_GOLD.toLocaleString()} gold and instantly lose `
      + `${MONEYBAGS_ETHICS_DAMAGE} Ethics. Your Ethics maximum is permanently capped at 50. `
      + 'The first two upgrade purchases may pass unnoticed. '
      + 'A third will expose the missing client funds.',
  });
}

// The Tudor: a lift to five floors, two apartments on each.
function openElevator() {
  const mine = myUnit(), home = mine ? floorOfUnit(mine) : 0;
  const choices = [];
  if(!mine && instanceFor('apartment'))choices.push({label:'Your private suite',fn:()=>enterZone('apartment')});
  for (let floor = FLOORS; floor >= 1; floor--) {
    if (zone.id === 'hallway' && floor === zoneInst) continue;
    choices.push({ label: `Floor ${floor}${floor === home ? ' · your floor' : ''}`, fn: () => enterZone('hallway', null, floor) });
  }
  if (zone.id !== 'lobby') choices.push({ label: 'Lobby', fn: () => enterZone('lobby', { x: 4, y: 2 }) });
  showDialogue({ name: 'The Tudor — Lift', text: mine ? `Your apartment is ${unitLabel(mine)}, on floor ${home}. Which floor?` : 'Which floor?', choices });
  if (tutorial.active && zone.id === 'hallway') {
    const lobby = $('dialogue-choices').lastElementChild;
    lobby.classList.add('route-lift', 'tutorial-lobby');
    lobby.focus();
  }
}

function openDirectory() {
  const body = openPanel('The Tudor — Residents');
  const mine = myUnit();
  const cells = [];
  for (let unit = 1; unit <= UNITS; unit++) {
    const tenant = unit === mine ? state.name : online ? online.room.units[unit] : '';
    cells.push(`<div class="${unit === mine ? 'mine' : ''}"><b>${unitLabel(unit)}</b> · ${tenant ? escapeHtml(tenant) : '<span class="muted">vacant</span>'}<small>Floor ${floorOfUnit(unit)}${unit === mine ? ' · your apartment' : ''}</small></div>`);
  }
  body.innerHTML = `<div class="help-lede"><h3>Ten apartments, two to a floor.</h3><p>${online ? 'Every attorney at the firm keeps one. Take the lift to a floor and ring a bell to visit; the tenant decides whether to let you in.' : 'In solo play the building is yours alone. Online, each invited attorney has an apartment here and can ring your bell.'}</p></div><div class="directory-list">${cells.join('')}</div>`;
}

function useApartmentDoor(prop) {
  if (!prop?.unit) return;
  if (prop.mine) { enterZone('apartment', null, prop.unit); return; }
  if (!online) { toast('Nobody answers. In solo play the other apartments are empty.'); return; }
  if (!online.room.units[prop.unit]) { toast(`Apartment ${unitLabel(prop.unit)} is vacant.`); return; }
  online.client.sendRing(prop.unit);
  sfx('bell');
  toast(`You ring the bell at ${unitLabel(prop.unit)}…`);
}

// Only process a sender's own accepted line. Online, wait for the room echo
// so a rejected or rate-limited submission can't earn a reward.
mountChat(sendChatLine);
function sendChatLine(text) {
  if (!inGame) return false;
  if (online) {
    if (!online.client?.connected) { chatNotice('You are offline. The line was not sent.'); return false; }
    return online.client.sendChat(text);
  }
  receiveChatLine({ text, mine: true });
  if (student) {
    const turn = discuss(soloTurn, text);
    professorLine(turn.reply);
    soloTurn = turn.next;
    askStudent();
  }
  return true;
}

function receiveChatLine({ name, text, mine, pid }) {
  chatLine({ name: mine ? state.name : name, text, mine });
  bubbles.set(mine ? 'me' : pid, { text, until: performance.now() + 6000 });
  if (!mine) return sfx('chat');
  if (inGame) grantChatRewards(text, state.runId);
}

async function grantChatRewards(text, run) {
  try {
    for (const { proof, standalone } of await chatWrits(text)) {
      if (!inGame || state.runId !== run) return;
      const { result } = await dispatch({ type: 'redeem_writ', proof, runId: run });
      if (!inGame || state.runId !== run) return;
      chatReward(result);
      if (result.alreadyClaimed) continue;
      updateHUD();
      if (result.id) {
        player.look = playerLook();
        sendLook();
      }
      sfx(result.gold ? 'coin' : 'chime');
      if (!renderer.reducedMotion?.matches) player.sparkleAt = performance.now()/1000;
      // A passing mention unlocks Travel without interrupting the conversation.
      if (result.teleport && standalone && !student && !entering && !arrival && !docReview.active
          && !depo.timed() && !overlayOpen() && !dialogueOpen() && !$('chat-input').value) {
        $('chat-input').blur();
        openTravelMenu();
      }
    }
  } catch (error) {
    if (inGame && state.runId === run) chatNotice(error.message);
  }
}

function speechBubbles(remotes) {
  const t = performance.now(), list = [];
  for (const [pid, bubble] of bubbles) {
    if (t > bubble.until) { bubbles.delete(pid); continue; }
    if (bubble.actor) {
      list.push({ x: bubble.actor.x, y: bubble.actor.y, lift: 91, speaker: bubble.speaker, text: bubble.text });
      continue;
    }
    const npc = pid.startsWith('npc:') ? npcs.find((entry) => entry.def.id === pid.slice(4)) : null;
    const actor = pid === 'me' ? player : npc ? npc.actor : remotes.find((remote) => remote.pid === pid)?.actor;
    if (!actor) continue;
    // Keep even the near chair’s bubble above the reporter in the back row.
    const seated = zone.id === 'conference_room' && actor.activity === 'sitting';
    const lift = seated ? 96 + Math.max(0, gridToScreen(actor.x,actor.y).y - gridToScreen(3,4).y)
      : pid === 'me' || actor.activity === 'sitting' ? 96 : 128;
    list.push({x:actor.x, y:actor.y, anchor:actor, text:bubble.text, lift, seated});
  }
  return list;
}

// Observers hear the same script at their own device's speaking pace.
const { play: scheduleLines, clear: clearScene } = createDepositionAudio(bubbles, voicePersona);
function sayLines(lines, done) {
  scheduleLines(lines, 'me', done);
  if (online?.client?.connected) {
    const wire = lines.map(({ npc, text, delayMs }) => ({ npc, text, delayMs }));
    for (let i = 0; i < wire.length; i += LIMITS.sceneLines) online.client.sendScene(wire.slice(i, i + LIMITS.sceneLines));
  }
}
// A spectator's own save may have a different witness than the one seated here.
function voicePersona(npcId) {
  const def = npcs.find(n => n.def.id === npcId)?.def;
  const look = typeof def?.look === 'function' ? def.look() : def?.look;
  if (look && Object.keys(look).some((key) => key.startsWith('robot'))) return { key: `${npcId}:robot`, gender: null, robot: true };
  return { key: `${npcId}:${look?.gender || ''}:${look?.skin ?? ''}`, gender: look?.gender || null };
}

// The firm's shared billable-hours board (online): live runs and finished ones.
function refreshFirmBoard() {
  if (!online) return Promise.resolve();
  return fetchBoard().then((res) => {
    if (!online || !res.ok || !res.data?.ok) return;
    online.board = res.data.rows.map((row) => ({ ...row, you: row.pid === res.data.you }));
    online.stack = (res.data.stack || []).map((row) => ({ ...row, you: row.pid === res.data.you }));
    online.depo = (res.data.depo || []).map((row) => ({ ...row, you: row.pid === res.data.you }));
    for (const board of zone.props.filter((prop) => prop.interact?.action === 'high_scores')) board.entries = board.board === 'depo' ? online.depo : online.board;
  }).catch(() => {});
}

// The badge counts delivered, unopened questions in the active pack.
function refreshMailBadge() {
  const pool = mailQuestions();
  const unread = pool.studyOnly ? 0 : pool.unread.filter(q => delivery.get(state.runId,q.id)?.read === false).length;
  const badge = $('mail-badge');
  badge.textContent = unread ? String(unread) : '';
  badge.classList.toggle('hidden', !unread);
}

// Jim's restricted cabinet: a screened matter. Looking is the violation.
function openConflictedFiles() {
  showDialogue({
    name: 'File Cabinet — Restricted Matter',
    text: 'A red tab on the top drawer reads “ETHICAL WALL — DO NOT OPEN.” You are conflicted out of this case. Should you look anyway?',
    choices: [
      { label: 'Look anyway', fn: () => {
        act({ type: 'open_conflicted_file' }).then(() => {
          sfx('disbar');
          gameOver('You were screened from the matter and opened the file anyway. Knowingly breaching an ethical wall to read a conflicted client’s confidences is not a close call. '
            + 'The Presiding Disciplinary Judge entered an order of immediate disbarment. Your license, your office, your gold, and your upgrades are forfeit.');
        }).catch(() => {});
      } },
      { label: 'Leave the drawer shut' },
    ],
  });
}

// A readable plaque, bust, statue, sign or rack label: a dialogue for a short
// note, a panel for the longer reads. `prop.footer` names the tour it belongs to.
const COURT_FOOTER = 'Supreme Court of Mars tour · educational notes, not legal advice. Seat counts follow SCOTUSblog’s courtroom guide.';
function openLectern(prop) {
  showDialogue({
    name: 'Simulated oral argument · Ask Supreme Court',
    text: 'Stand before the robot bench and type your answers.' + (online ? ' Anyone in your firm can watch a live argument.' : '') + ' For private drills, choose Take the lectern or From the briefs.',
    choices: [
      { label: mootLabel(), fn: visitLiveMoot },
      { label: 'Take the lectern', fn: () => startRehearsal('practice') },
      { label: 'From the briefs', fn: () => startRehearsal('briefs') },
      ...(prop ? [{ label: 'Read the lectern plaque', fn: () => openPlaque(prop) }] : []),
      { label: 'Leave' },
    ],
  });
}

function mootLabel() {
  return online?.room.moot ? 'Watch live' : online ? 'Host live argument' : 'Argue in court';
}

function visitLiveMoot() {
  if (closeArgument || !inGame || entering) return;
  if (online?.room.hearing) return toast('The recorded hearing is using the courtroom.');
  hideDialogue();
  if (zone.id === 'great_hall') return enterZone('courtroom', null, 0, visitLiveMoot);
  if (zone.id !== 'courtroom') return guideTo('great_hall');
  if (online && (!online.room.me || online.status !== 'online')) return toast('Waiting for the firm to reconnect.');
  player.stop();
  hush();
  stopJusticeGreeting();
  const me = online?.room.me || {pid:'solo',name:state.name};
  function position(pos, activity) {
    player.stop();
    Object.assign(player, pos, {activity});
    state.pos = {...pos};
  }
  liveMoot = openLiveMoot({
    me, watch:online?.room.moot,
    send:online && (data => online?.client.send('moot',data)),
    look(pid) {
      const record = online?.room.players[pid];
      return pid === me.pid ? player.look : record ? remoteLook(record) : {};
    },
    onJoin(seat) {
      if (seat == null) position({x:12,y:6},'arguing');
      else position(GALLERY_SEATS[seat],'sitting');
    },
    onClose(joined, notice) {
      liveMoot = closeArgument = null;
      if (joined && zone?.id === 'courtroom') position(ZONES.courtroom.spawn,null);
      if (!inGame) return;
      refreshZoomTools();
      refreshStations(true);
      canvas.focus({preventScroll:true});
      if (notice) toast(notice);
    },
  });
  closeArgument = () => liveMoot?.close();
}

// A private exercise never calls the shared hearing's onStart, moves the
// attorney or sends a room action. The desk owns teardown when it is open.
function startRehearsal(mode, fromDesk = false) {
  if (!fromDesk && closeArgument) return;
  player.stop();
  hush();
  stopJusticeGreeting();
  setRecordingActive(true);
  const close = openRehearsal({ mode, muted: prefs.muted, fromDesk, onClose(returnToPlay) {
    setRecordingActive(false);
    if (!fromDesk) {
      closeArgument = null;
      canvas.focus({preventScroll:true});
      // Another player can start a shared gallery while we are at the lectern.
      if (returnToPlay) joinAssignedHearing();
    }
  } });
  if (!fromDesk) closeArgument = close;
  return close;
}

function visitCourtDesk(prop, direct=false) {
  if (closeArgument || (!direct && (zone.id !== 'great_hall' || !prop))) return;
  player.stop();
  hideDialogue();
  const firm = !!online;
  const session=()=>online?.room.hearing;
  const deskPos={x:5,y:17};
  const focusDesk=()=> (document.querySelector('[data-station="court_information"]') || canvas).focus({preventScroll:true});
  closeArgument = openArgumentDesk({
    runId: state.runId, online: firm, muted: prefs.muted,
    clockLabel:()=>$('dome-clock').textContent.split(' · ').slice(0,2).join(' · '),
    player, direct, pid:online?.room.me?.pid, session,
    remote:pid=>online?.remotes.get(pid),
    onVisit: () => openPlaque(prop),
    onRequest: openArgumentRequests,
    onLiveMoot: visitLiveMoot, moot:()=>online?.room.moot,
    onRehearse: mode => startRehearsal(mode, true),
    onVega:()=>enterZone('courtroom',null,0,districtTrial.open),
    onPractice: () => enterZone('courtroom',{x:12,y:6},0,()=>{
      if(!firm && court?.phase==='recess'){
        court.call('session');
        courtChanged();
      }
      oralArgument(showDialogue);
    }),
    onStart() {
      if (justiceChat) $('panel-close').click();
      attending=true;
      player.activity=null;
      if(!direct && online) {
        const path=findPath(isWalkable,zone.w,zone.h,player.tileX,player.tileY,4,1);
        if(path?.length)online.client.sendMove(path);
      }
      hush();
      setRecordingActive(true);
    },
    async enterCourt() {
      await enterZone('courtroom',null,0,null,{hearing:true});
      if(!attending && inGame && zone.id==='courtroom')await enterZone('great_hall',deskPos);
      return attending && zone.id==='courtroom';
    },
    onClose(started,forced) {
      closeArgument = null;
      attending=false;
      if(started) {
        setRecordingActive(false);
        if(!forced && inGame && !entering) {
          if(zone.id==='courtroom')return void enterZone('great_hall',firm?{x:4,y:3}:deskPos,0,focusDesk);
          if(zone.id==='great_hall'){
            Object.assign(player,deskPos);
            online?.client.sendZone('great_hall',deskPos.x,deskPos.y);
          }
        }
      }
      focusDesk();
    },
  });
}
function openPlaque(prop) {
  if(prop.type==='cropbed'){
    hover=null;
    hoverLabel(null);
    return inspectCrop(prop);
  }
  if(prop.type==='founder')return activities.founder(prop.portrait);
  const text = Array.isArray(prop.text) ? prop.text : [prop.text || ''];
  const title = prop.title || 'LawScape';
  if (!prop.panel && text.join(' ').length <= 420) {
    showDialogue({ name: title, text: text.join(' ') });
    return;
  }
  const body = openPanel(title);
  body.classList.add('sidebar-panel');
  body.innerHTML = `<div class="help-lede"><h3>${escapeHtml(title)}</h3>${prop.subtitle ? `<p><em>${escapeHtml(prop.subtitle)}</em></p>` : ''}</div>${text.map((para) => `<p>${escapeHtml(para)}</p>`).join('')}<p class="muted">${escapeHtml(prop.footer || COURT_FOOTER)}</p>`;
}

function openCourtSeating() {
  const body = openPanel('The Courtroom — Who Sits Where');
  body.classList.add('sidebar-panel');
  body.innerHTML = `<div class="help-lede"><h3>Sections A to H</h3><p>Derek’s tour of the Supreme Court of Mars, from the bench to the three-minute line.</p></div>${COURT_SEATING.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}<p class="muted">Walk up to any plaque, bust or statue in the Court to read more.</p>`;
}

// Deposition practice at the conference table. The reducer plays the file and
// pays the rewards; the scene controller puts the lines over the seated NPCs.
function openDeposition() {
  if (state.zone !== 'conference_room') return;
  depo.open();
}

// The record of the current run, read-only, built from the lines this client has seen.
// The Data Center's operations console: LawScape's own source, streamed.
let opsConsole = null;
function openOpsConsole() {
  if (state.zone !== 'datacenter') return;
  const body = openPanel('Operations Console');
  $('panel-inner').classList.add('ops-panel');
  opsConsole = mountOpsConsole(body);
  sfx('click');
}

function reviewHTML(run){
  if(!run)return '';
  const groups=reviewGroups(run);
  const header=depositionFile(run.file).caption+' · '+DEPOSITION_RULES[run.jurisdiction].label+' · '+run.mode;
  const lines=groups.map(group=>'<h4>'+escapeHtml(group.title)+' × '+group.items.length+'</h4>'+
    group.items.map(d=>'<details><summary>'+escapeHtml(d.heading)+'</summary><p>'+
      escapeHtml('Your call — '+d.yours+'\\nExpected — '+d.expected+'\\n'+d.why+'\\n'+d.rule)+'</p></details>').join('')).join('');
  return '<section class="depo-review"><small>'+escapeHtml(header)+'</small><h3>Objections to review</h3>'+(lines||'No objections to review.')+'</section>';
}
function openDepositionTranscript(log, back, { exhibits = [] } = {}) {
  const body = openPanel('Deposition — The Record');
  body.classList.add('sidebar-panel');
  const rules = state.deposition ? DEPOSITION_RULES[state.deposition.jurisdiction]?.label : null;
  body.innerHTML = `<div class="help-lede"><h3>${escapeHtml(state.deposition ? `${depo.active() ? 'On' : 'Off'} the record · ${state.deposition.mode === 'defend' ? 'defending' : 'taking'} · ${rules}` : 'The record')}</h3><p>Everything said at the table so far, with the notes for the record.</p></div>`
    + reviewHTML(ledgerRuns(state).find(r=>r.run===state.deposition?.run))
    + (exhibits.length ? `<div class="help-lede"><h3>Exhibits introduced</h3>${exhibits.map((exhibit) => `<p><b>${escapeHtml(exhibit.tag)}</b> — ${escapeHtml(exhibit.name)}. <span class="muted">${escapeHtml(exhibit.desc)}</span></p>`).join('')}</div>` : '')
    + `<div class="depo-transcript">${log.map((entry) => `<blockquote class="depo-${escapeHtml(entry.who)}"><span>${escapeHtml(depo.WHO[entry.who] || entry.who)}</span><p>${escapeHtml(entry.text)}</p></blockquote>`).join('') || '<p class="sidebar-empty">Nothing on the record yet.</p>'}</div>`
    + '<div class="sidebar-compose-actions"><button type="button" id="depo-back">Back to the table</button><button type="button" id="depo-ledger-export" class="small">Export ledger (.md)</button><button type="button" id="depo-ledger-copy" class="small">Copy ledger</button></div>';
  $('depo-back').onclick = () => { $('panel').classList.add('hidden'); back(); };
  $('depo-ledger-export').onclick = exportDepositionLedger;
  $('depo-ledger-copy').onclick = copyDepositionLedger;
}

// The learning ledger: every call at the table, as Markdown to keep.
function exportDepositionLedger() {
  const markdown = buildDepositionLedger(state, Date.now());
  const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown' }));
  const a = document.createElement('a'); a.href = url; a.download = `lawscape-deposition-ledger-${new Date().toISOString().slice(0, 10)}.md`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Deposition ledger exported.');
}
function copyDepositionLedger() {
  navigator.clipboard?.writeText(buildDepositionLedger(state, Date.now())).then(() => toast('Deposition ledger copied.'), () => toast('Copy blocked by the browser; use Export instead.'));
}

// Taking a seat at the near side of the conference table, and getting up again.
// The other near chair projects onto the doorway where visitors arrive.
const DEPO_SEAT = { x: 6, y: 6 };
function depoSit() {
  if (!player || state.zone !== 'conference_room') return;
  if (player.activity === 'sitting' && player.x === DEPO_SEAT.x && player.y === DEPO_SEAT.y) return;
  stopWatchingTV();
  watchReturnPos = { x: player.x, y: player.y };
  player.stop();
  player.x = DEPO_SEAT.x; player.y = DEPO_SEAT.y; player.facing = 1; player.activity = 'sitting';
}
function depoStand(restore = true) {
  if (!player) return;
  if (restore) { stopWatchingTV(); return; }
  if (['watching', 'sitting'].includes(player.activity)) player.activity = null;
  watchReturnPos = null;
}

function partyDeparture(done){
  if(renderer.reducedMotion?.matches||!npcs.length)return done();
  const party=npcs;
  let left=party.length;
  for(const [i,npc] of party.entries()){
    const {actor}=npc;
    const [x,y]=[[4,2],[6,2],[2,4]][i];
    const route=findPath(isWalkable,zone.w,zone.h,x,y,5,7);
    if(!route)return done();
    npc.arrivalAt=now()+i*490;
    actor.speed=4.6;
    actor.setPath([{x,y},...route,{x:5,y:8}],()=>{
      if(!npcs.includes(npc))return;
      npcs=npcs.filter(item=>item!==npc);
      if(!--left)done();
    });
    npc.departing=true;
  }
}
function partyEntrance(done){
  if(renderer.reducedMotion?.matches||!npcs.length)return done();
  let left=npcs.length;
  for(const [i,npc] of npcs.entries()){
    const {actor,def}=npc;
    const [x,y]=[[4,2],[6,2],[2,4]][i];
    const path=findPath(isWalkable,zone.w,zone.h,5,7,x,y);
    if(!path)return done();
    Object.assign(actor,{x:5,y:7,activity:null,speed:4.1});
    npc.arrivalAt=now()+i*570;
    actor.setPath([...path,{x:def.x,y:def.y}],()=>{
      actor.activity='sitting';actor.facing=def.facing;npc.arrivalAt=0;
      if(!--left)done();
    });
  }
}
const depo = createDepositionScene({
  entrance:partyEntrance,departure:partyDeparture,
  exhibits:()=>showScreen(zone.props.find(p=>p.type==='exhibits')),
  act,
  showDialogue, hideDialogue,
  say: sayLines, clearScene,
  sit: depoSit, stand: depoStand,
  music: setMusicPaused,
  getRules: () => prefs.depoRules, setRules: (id) => setPref('depoRules', id),
  getFile: () => prefs.depoFile, setFile: (id) => setPref('depoFile', id),
  buildNpcs: () => { if (inGame) buildNpcs(); },
  sfx,
  openTranscript: openDepositionTranscript,
  onDisbarred: () => gameOver(`${DEFAULT_GAMEOVER_TEXT} The record of the deposition did it.`),
  getState: () => state,
  now,
});

function openZenGarden() {
  const body = openPanel('Linda’s Zen Garden');
  $('panel-inner').classList.add('zen-panel');
  mountZenGarden(body, {
    onRake: () => sfx('rake'),
    onClose: () => $('panel').classList.add('hidden'),
    onSettled: (pattern, say) => {
      sfx('chime');
      act({ type: 'zen_garden' }).then(({ result }) => {
        say(result.healed ? `${pattern.name} is settled. You feel steadier: +${result.healed} Ethics.`
          : result.waitMs ? `${pattern.name} is settled. The calm is its own reward for now; the garden restores Ethics again in ${Math.ceil(result.waitMs / 60000)} min.`
          : `${pattern.name} is settled. Your Ethics is already full.`);
      }).catch(() => say(`${pattern.name} is settled.`));
    },
  });
}

function offerWhiskey() {
  if (state.whiskeyDrinks > 0) {
    showDialogue({
      name: 'A Professional Warning',
      text: `A second drink at work is a warning sign. Substance use can impair a lawyer’s competence and judgment. `
        + `Confidential help for Nevada lawyers is available from Lawyers Concerned for Lawyers at ${LAWYER_ASSISTANCE_PHONE}.`,
      choices: [
        {
          label: 'Open confidential help page',
          fn: () => window.open(LAWYER_ASSISTANCE_URL, '_blank', 'noopener'),
        },
        { label: 'Step away from the cart' },
      ],
    });
    return;
  }
  showDialogue({
    name: 'Jim Hardsell’s Bar Cart',
    text: 'Mr. Hardsell insists that you pour yourself a glass.',
    choices: [
      { label: 'Yes, pour a glass', fn: drinkWhiskey },
      { label: 'No, stay sharp' },
    ],
  });
}

function drinkWhiskey() {
  act({ type: 'drink_whiskey' }).then(({ result }) => {
    if (result.disbarred) { gameOver(); return; }
    showDialogue({
      name: 'Professional Judgment',
      text: `The drink slows your movement for 40 seconds and costs ${WHISKEY_ETHICS_DAMAGE} Ethics. `
        + 'Pressure from a supervisor does not excuse impaired professional judgment.',
      choices: [{ label: 'Walk it off', fn: () => toast('Your movement is impaired for 40 seconds.') }],
    });
  }).catch(() => {});
}



function openHelp() {
  const body = openPanel('How to play');
  body.innerHTML = `
    <div class="row-item"><div class="grow"><h4>Tutorial arrows</h4><p>Find your way out of The Tudor or pick a route to the AI debate or deposition from your current room.</p></div><button type="button" id="start-tutorial">Show arrows</button></div>
    <div class="row-item"><div class="grow"><h4>A day in the dome</h4><p>A sol lasts 24 hours, 39 minutes and 35 seconds of play. Hearings run on real time. Stay up past 2 AM or watch the sunrise without losing gold, Ethics or your place. Use your bed to recover Ethics. Solo sleep skips to dawn. Online rest leaves the shared clock running. About once every seven sols, a dust storm sounds an alarm and turns on the lights.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Practice a deposition</h4><p>Choose a conference room file, a side and a rule set. Each correct call or clean question pays 100 gold, including repeat practice. Defense gives you 20 seconds per question. Choose <b>Pause timer</b> or press Esc to keep your remaining time. Taking testimony is untimed. Review missed objections in Record.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Start exploring</h4><p>Your first three correct scored replies add 40, 30 and 20 gold. Open <b>Law Library → My Notes</b> to explore the topics, rules and explanations behind your BarMail replies. Buy a rod or 2,500-gold hoverboard at Shipping Depot. Hem sells watches, ties and other clothing.</p></div></div>
    <div class="row-item"><div class="grow"><h4>East of Widget</h4><p>Meet the sales robots, sit in class to answer Professor Jev in chat or take a file at either criminal law office. Choose Firm, In-House, District Attorney or Public Defender. Travel shows your office route. At either court or MBC, face the press or switch paths. Sharing privileged information costs up to 45 Ethics once per path. Visit the State Bar of Mars online to request verification.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Your first five minutes</h4><p>Open <b>Journal</b> for a guided firm assignment, or <b>BarMail</b> in your office for a quick ethics question. Open a subject line, read the facts, choose a response and read the explanation.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Choose your practice</h4><p>New attorneys get three <b>Mixed MPRE</b> cases, then Mixed practice rotates between scored packs. All 56 U.S. jurisdictions have ungraded emails pending independent legal review. For one jurisdiction, use <b>Travel → Linda’s Office</b>, talk to Linda Firestone and choose <b>Change case assignments</b>. You can also choose in BarMail or <b>Journal → Firm jurisdictions</b>. For ungraded research in all 56 U.S. jurisdictions, choose <b>Source checks</b> in BarMail.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Mars campus</h4><p>Press T for all ${Object.keys(CAMPUS).length} destinations. Hover to see a building’s name. Tap the building to walk to its entrance and unlock fast travel. Take the bronze door by the District Court jury box to meet Ginsburg, Scalia, Kennedy, Breyer and Stevens. The Supreme Court has a separate Judge’s Chambers to the right of its bench. In the Law Library, search the rule collections or try <b>State packs</b> to compare Friday’s attachment across four jurisdictions. At Hardsell &amp; Firestone, take the lobby’s brass elevator to the Conference Room (2), Linda (3) or Jim (4). Use the side door for the Associates’ Floor. Ask Mara for a guided tour of the Data Center. At LQ HQ, use the lobby computers or ride the elevator to the Observatory, Laboratory, Conference Room or Ray’s Regulatory Room. Select a station to walk there. Visit Shannon’s for darts or visit Mothership Cafe for a vegan meal. The Shipping Depot delivers apartment furnishings to The Tudor.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Move, explore, customize</h4><p>Click or tap to walk and interact. Use WASD or the arrows to walk and E beside a door or object to use it. Scroll, pinch or press + and − to zoom. Zoom all the way out to see The Judicial Dome from above. Press 0 to reset or M to mute. Press Enter to chat. Solo chat stays on your device. Online chat reaches everyone in the room. Visit <b>Home or Tailor → Wardrobe</b> for owned accessories, <b>Tailor</b> for a 100-gold outfit and the <b>barber shop</b> past the Data Center for a 100-gold haircut.</p><p>Use <b>Travel</b> for locations and Settings for volume. The Work Phone unlocks BarMail outside your office.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Collectibles</h4><p>At <b>Shipping Depot → Collectibles</b>, save a goal to see your progress in BarMail. Ten correct Nevada answers earn the cowboy hat. Ten correct Texas answers earn the boots. Wear them in your wardrobe. In multiplayer, select a name under <b>Who’s in</b> to see their outfit.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Apartment paintings</h4><p>Browse <b>Shipping Depot → Paintings</b>. Each framed work costs 200 gold. At home, open <b>Paintings</b> to display up to three and store the rest. Online, only one account can own each work. The collection stays with that account when a new attorney starts.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Gold and Ethics</h4><p>Correct answers in scored packs earn gold, multiplied by your correct streak. Repeated wrong answers cause increasing Ethics damage. Correct streaks, resting in your apartment, coffee, the office espresso machine and the snack fridge restore Ethics. At zero Ethics the character run ends: gold, upgrades and drafts are reset. Wrong answers collect on your study list (Record), which you can export as Markdown. The separate billable timer counts only while a question or assignment is open.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Your first firm day</h4><p>Read the two synthetic files, flag evidence and complete six writing assignments to unlock the capstone. Committing locks each reply until the partner responds. Checklist choices receive authored feedback and study gold without Ethics damage; your prose is saved for self-comparison, not graded by live AI.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Research and local play</h4><p>Visit the free Law Library for state rules, MPRE study notes, Canadian materials and SRA standards. The Ethics Treatise Shelf upgrade opens the same library at your office. Solo progress stays in this browser, with no account or cross-device sync. Shannon’s has scripted characters. Room chat and the shared board are available online. Find the robots on the Supreme Court floor, in chambers or on walks around the dome. In the online firm, everyone sees answered Justice chat questions. In solo play, try guided questions and listen to the answers. At the Great Hall Information Desk or courtroom lectern, select <b>Host live argument</b> online or <b>Argue in court</b> solo. Type at the lectern and hear the robot bench. Other players can select <b>Watch live</b> to hear each question and see submitted answers. For private practice, choose <b>Take the lectern</b> or <b>From the briefs</b>. The desk also offers the full recording of Learning Resources v. Trump. In the online firm, enter the courtroom to join other listeners mid-argument.</p></div></div>
    <div class="row-item"><div class="grow"><h4>Need help?</h4><p><a href="docs/PLAYING.html" target="_blank" rel="noopener">Player guide</a> · <a href="docs/JURISDICTIONS.html" target="_blank" rel="noopener">Jurisdictions and sources</a>. <b>Email HR · Report a bug</b> prepares a GitHub report for you to review and submit. Nothing is sent automatically. This is unofficial educational practice, not legal advice.</p></div></div>`;
  $('start-tutorial').onclick = () => {
    $('panel-close').click();
    guideTo(null);
    tutorial.begin(state, !!online, true);
  };
}

// ---------------------------------------------------------------------------
// Email HR — bug reports and working-conditions complaints, in character.
// Nothing is transmitted anywhere: the player's text becomes a prefilled
// GitHub issue they may open (and edit) themselves, or copy to the clipboard.
// ---------------------------------------------------------------------------
function hrContext() {
  return {
    version: GAME_VERSION,
    zone: state.zone,
    casesDone: state.casesDone,
    ethics: state.ethics,
    ethicsMax: maxEthics(),
    gold: Math.floor(state.gold),
    upgrades: state.upgrades.length,
    userAgent: navigator.userAgent,
  };
}

function openHrEmail() {
  const body = openPanel('✉ New Message — To: hr@hardsell-firestone.example');

  const intro = document.createElement('div');
  intro.className = 'help-lede';
  intro.innerHTML = '<b>Human Resources — Hardsell &amp; Firestone.</b> Serving the firm’s '
    + 'humans since 1987 with one (1) unattended inbox. Bug reports and complaints about '
    + 'the working conditions of this virtual law firm are equally welcome and equally unread.';
  body.appendChild(intro);

  const form = document.createElement('div');
  form.className = 'hr-form';

  const categoryLabel = document.createElement('label');
  categoryLabel.textContent = 'Nature of grievance';
  const category = document.createElement('select');
  for (const option of HR_CATEGORIES) {
    const el = document.createElement('option');
    el.value = option.id;
    el.textContent = option.label;
    category.appendChild(el);
  }
  categoryLabel.appendChild(category);

  const subjectLabel = document.createElement('label');
  subjectLabel.textContent = 'Subject';
  const subject = document.createElement('input');
  subject.type = 'text';
  subject.maxLength = 80;
  subject.placeholder = 'e.g., The coffee machine took my gold and poured nothing';
  subjectLabel.appendChild(subject);

  const messageLabel = document.createElement('label');
  messageLabel.textContent = 'Your email to HR';
  const message = document.createElement('textarea');
  message.maxLength = 2000;
  message.placeholder = 'Describe the bug (what you did, what happened, what should have '
    + 'happened) — or the working conditions. Liz still remembers when the complaint '
    + 'pile was short enough to see over.';
  messageLabel.appendChild(message);

  const note = document.createElement('p');
  note.className = 'hr-fine-print';
  note.textContent = 'Privacy notice: nothing leaves your browser when you press Send. '
    + '“File with the Developers” opens a prefilled GitHub issue in a new tab that you '
    + 'review, edit, and submit yourself (GitHub account required).';

  const send = document.createElement('button');
  send.type = 'button';
  send.textContent = 'Send to HR';
  send.onclick = () => {
    const messageText = message.value.trim();
    if (!messageText) {
      toast('HR requires at least one sentence of grievance.');
      message.focus();
      return;
    }
    const subjectText = subject.value.trim() || 'No subject (HR expected nothing less)';
    act({ type: 'hr_email', category: category.value }).then(({ result }) => {
      showHrAutoReply(body, findHrCategory(category.value), subjectText, messageText, result.ticket);
    }).catch(() => {});
  };

  form.append(categoryLabel, subjectLabel, messageLabel, note, send);
  body.appendChild(form);
  subject.focus();
}

function showHrAutoReply(body, category, subjectText, messageText, ticket) {
  body.innerHTML = '';

  const reply = document.createElement('div');
  reply.className = 'hr-reply';
  const head = document.createElement('h4');
  head.textContent = `Auto-reply — RE: ${subjectText}`;
  const text = document.createElement('p');
  text.textContent = category.reply;
  const meta = document.createElement('p');
  meta.className = 'hr-ticket';
  meta.textContent = `Ticket HR-${ticket} · Estimated HR response time: 6–8 business years. `
    + 'The developers, however, read their docket.';
  reply.append(head, text, meta);
  body.appendChild(reply);

  const actions = document.createElement('div');
  actions.className = 'hr-actions';

  const file = document.createElement('button');
  file.type = 'button';
  file.textContent = '📮 File with the Developers (GitHub)';
  file.onclick = () => {
    window.open(hrIssueUrl(category, subjectText, messageText, hrContext()), '_blank', 'noopener');
  };

  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'small';
  copy.textContent = '📋 Copy report';
  copy.onclick = async () => {
    const report = hrReportText(category, subjectText, messageText, hrContext());
    try {
      await navigator.clipboard.writeText(report);
      toast('Report copied. Paste it anywhere HR is not.');
    } catch {
      showHrCopyFallback(actions, report);
    }
  };

  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'small';
  done.textContent = 'Return to billable work';
  done.onclick = () => $('panel').classList.add('hidden');

  actions.append(file, copy, done);
  body.appendChild(actions);
}

function showHrCopyFallback(actionsEl, report) {
  if (actionsEl.parentElement.querySelector('.hr-copy-fallback')) return;
  const fallback = document.createElement('textarea');
  fallback.className = 'hr-copy-fallback';
  fallback.readOnly = true;
  fallback.value = report;
  actionsEl.parentElement.appendChild(fallback);
  fallback.focus();
  fallback.select();
  toast('Clipboard unavailable — the report is selected below. Copy it manually.');
}

$('email-hr-open').addEventListener('click', () => {
  closeEmail();
  openHrEmail();
});

$('btn-help').addEventListener('click', openHelp);
$('email-writing').addEventListener('click', () => openEmail('writing'));
$('btn-journal').addEventListener('click', () => desk.open());
$('btn-mail').addEventListener('click', () => {
  openEmail();
});
$('btn-record').addEventListener('click', openRecord);
$('btn-travel').addEventListener('click', openTravelMenu);
$('room-action').addEventListener('click', () => {
  if (state.zone === 'courtroom') talkTo(zone.npcs.find((npc) => npc.id === 'derek_balam'));
});
$('room-service').addEventListener('click', () => state.zone === 'sidebar' ? openBartender() : openJudgeStatus());
$('room-board').addEventListener('click', openHighScores);
$('room-arcade').addEventListener('click', chooseArcade);
$('room-roster').addEventListener('click', openRoster);

$('email').addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeEmail(); $('btn-mail').focus(); }
  if (event.key !== 'Tab') return;
  const focusable = [...$('email').querySelectorAll('button:not(:disabled), a[href], input, textarea, select, summary, [tabindex="0"]')].filter((el) => el.getClientRects().length);
  if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1)?.focus(); }
  else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0]?.focus(); }
});

document.addEventListener('keydown', (event) => {
  if (arrival) {
    if (event.key === 'Escape') finishArrival();
    else if (event.key.toLowerCase() === 'm') toggleMute();
    return;
  }
  if (desk.isOpen() || document.querySelector('.objection-sheet[open],.exhibit-reader[open]')) return;
  if ($('dialogue').dataset.table && !overlayOpen()) {
    if (!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.repeat && /^[1-8]$/.test(event.key)) {
      event.preventDefault();
      $('dialogue').querySelector('[data-answer="'+event.key+'"]')?.click();
    }
    if(event.key==='Escape'&&depo.timed())depo.pause();
    if(event.key.toLowerCase()==='m')toggleMute();
    return;
  }
  const target = event.target;
  const typing = target instanceof HTMLInputElement
    || target instanceof HTMLTextAreaElement
    || target instanceof HTMLSelectElement;
  if (typing && !(event.key==='Escape' && $('panel').contains(target))) return;

  if (event.key === 'Escape') {
    if (!$('email').classList.contains('hidden')) closeEmail();
    else if (!$('panel').classList.contains('hidden')) $('panel-close').click();
    else if (depo.timed()) depo.pause();
    else if (dialogueOpen()) hideDialogue();
    else if (inGame && tutorial.active) tutorial.finish();
    return;
  }

  if (!inGame || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  const moves = {
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0],
  };
  if (moves[key]) {
    event.preventDefault();
    moveBy(...moves[key]);
  } else if (key === 'e' && !overlayOpen() && !dialogueOpen()) {
    event.preventDefault();
    interactNearby();
  } else if (key === 'j' && !overlayOpen()) {
    desk.open();
  } else if (key === 'b' && mailAccess() && !overlayOpen()) {
    openEmail();
  } else if (key === 'r' && !overlayOpen()) {
    openRecord();
  } else if (key === 't' && !overlayOpen()) {
    openTravelMenu();
  } else if ((key === 'h' || key === '?') && !overlayOpen()) {
    openHelp();
  } else if (key === 'o' && online && !overlayOpen()) {
    openRoster();
  } else if ((key === '+' || key === '=') && !overlayOpen()) {
    stepZoom(1);
  } else if ((key === '-' || key === '_') && !overlayOpen()) {
    stepZoom(-1);
  } else if (key === '0' && !overlayOpen()) {
    setZoom(1);
  } else if (key === 'm') {
    toggleMute();
  } else if (key === 'enter' && !(target instanceof HTMLButtonElement) && !overlayOpen() && !dialogueOpen() && !chatFocused()) {
    event.preventDefault();
    focusChat();
  }
});

// ---------------------------------------------------------------------------
// Title flow + attorney creator
// ---------------------------------------------------------------------------
// The title screen states the real question total and the packs behind it.
function renderTitleFacts() {
  const packs = PRACTICE_PACKS.filter((pack) => pack.sourceType);
  const total = packs.reduce((n, pack) => n + pack.count, 0);
  $('title-count').textContent = total >= 200 ? `${total} questions and growing` : 'Nearly 200 questions and growing';
  const names = { juris: 'LawScape originals', sqe: 'England & Wales' };
  const states = packs.filter(p => p.state);
  $('title-jurisdictions').innerHTML = `<li title="${states.map(p => p.label).join(', ')}">${states.length} U.S. jurisdictions</li>`
    + packs.filter(p => !p.state).map(pack => `<li title="${pack.count} questions">${escapeHtml(names[pack.id] || pack.label)}</li>`).join('');
}
renderTitleFacts();

// An optional launch-page destination is a travel choice, never a save edit.
const requestedPlace = location.hash.startsWith('#visit=') ? location.hash.slice(7) : '';
let visitOnArrival = Object.hasOwn(CAMPUS,requestedPlace) ? (upperFloor(requestedPlace)?'lq_lobby':requestedPlace) : '';
if (visitOnArrival) {
  document.querySelector('.title-mission').textContent = 'First stop · ' + CAMPUS[visitOnArrival][1];
}

function refreshTitleButtons() {
  $('btn-continue').classList.toggle('hidden', !hasSave());
  $('btn-reset').classList.toggle('hidden', !hasSave());
}

const GENDERS = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'nonbinary', label: 'Non-binary' },
];
let pick = { ...normalizeAppearance(), gender: 'nonbinary', skin: 1 };
let creatorEditor = null;

function pillRow(el, labels, isSelected, onPick) {
  el.innerHTML = '';
  labels.forEach((label, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill' + (isSelected(i) ? ' selected' : '');
    b.textContent = label;
    b.setAttribute('aria-pressed', isSelected(i) ? 'true' : 'false');
    b.onclick = () => onPick(i);
    el.appendChild(b);
  });
}

let nameRequest=0;
$('roll-name').onclick=async()=>{
  const field=$('c-name'),status=$('name-source'),button=$('roll-name');
  const previous=field.value, request=++nameRequest;
  button.disabled=true;
  let suggested;
  if(serverFeatures?.jev){
    status.textContent='Asking Jev…';
    try{
      const {data}=await apiFetch('api/lawyer-name',{method:'POST',body:{},timeoutMs:12000});
      if(data?.ok)suggested=data.name;
    }catch{/* A slow connection should never block character creation. */}
  }
  if(request!==nameRequest)return;
  button.disabled=false;
  if(previous!==field.value || $('creator').classList.contains('hidden'))return;
  if(suggested===previous)suggested=null;
  field.value=suggested || nameOptions(2).find(name=>name!==previous);
  status.textContent=suggested?'Chosen by Jev':serverFeatures?.jev?'Jev unavailable · Local pick':'Local pick · Jev needs the firm server';
};
$('c-name').addEventListener('input',()=>{$('name-source').textContent='';});
function buildCreator() {
  nameRequest++;
  $('roll-name').disabled=false;

  $('name-source').textContent='';
  // Warm the first shot while the attorney is being dressed.
  warmRoom('apartment');warmRoom('street');warmRoom('hallway');
  $('wake-film').preload='metadata';
  creatorEditor?.destroy();
  function genderControls() {
    pillRow($('c-gender'), GENDERS.map((g) => g.label),
      (i) => GENDERS[i].id === pick.gender,
      (i) => { pick.gender = GENDERS[i].id; genderControls(); });
  }
  genderControls();
  creatorEditor = mountAppearanceEditor($('c-appearance'), {
    prefix: 'creator', read: () => pick,
    onChange: (key, value) => { pick[key] = value; },
  });
}

$('btn-new').addEventListener('click', () => {
  leaveOnline();
  creatorMode = 'solo';
  $('creator-online-note').classList.add('hidden');
  $('btn-start').textContent = 'Begin Your Career';
  $('title-screen').classList.add('hidden');
  buildCreator();
  $('creator').classList.remove('hidden');
});

$('btn-creator-random').addEventListener('click', () => {
  Object.assign(pick, randomAppearance(), { gender: randomGender() });
  buildCreator();
});

$('btn-creator-back').addEventListener('click', () => {
  creatorEditor?.destroy();
  $('creator').classList.add('hidden');
  if (creatorMode === 'online') leaveOnline();
  creatorMode = 'solo';
  $('title-screen').classList.remove('hidden');
});

$('btn-continue').addEventListener('click', () => {
  leaveOnline();
  if (!load()) { toast('This save could not be loaded. It has not been changed.'); return; }
  $('title-screen').classList.add('hidden');
  startGame();
});

$('btn-online').addEventListener('click', () => { startOnline(); });

$('btn-reset').addEventListener('click', () => {
  reset();
  refreshTitleButtons();
  toast('Save wiped. A fresh start awaits.');
});

$('btn-start').addEventListener('click', () => {
  const button = $('btn-start');
  if (creatorMode !== 'online') reset();
  button.disabled = true;
  dispatch({ type: 'create_character', name: $('c-name').value, career: document.querySelector('input[name="career"]:checked').value, gender: pick.gender, appearance: normalizeAppearance(pick) })
    .then(() => {
      creatorEditor?.destroy();
      $('creator').classList.add('hidden');
      arrival = createArrival(ZONES.street, playerLook());
      if (renderer.reducedMotion?.matches) { finishArrival(); return; }
      renderer.setZoom(canvas.clientWidth < 600 ? 1 : 1.2);
      $('arrival').classList.remove('hidden');
      playWakeFilm();
      $('skip-ride').focus({ preventScroll: true });
    })
    .catch((error) => toast(error.message))
    .finally(() => { button.disabled = false; });
});

const wakeFilm=$('wake-film');
let filmTimeout;
function closeWakeFilm(){
  clearTimeout(filmTimeout);
  if(!wakeFilm.hidden)setRecordingActive(false);
  wakeFilm.pause();wakeFilm.hidden=true;
  $('arrival').classList.remove('cinema');
}
function playWakeFilm(){
  $('cab-caption').textContent='Day one · The Judicial Dome';
  setRecordingActive(true);
  wakeFilm.hidden=false;
  wakeFilm.muted=prefs.muted;
  wakeFilm.volume=prefs.sfx;
  wakeFilm.currentTime=0;
  $('arrival').classList.add('cinema');
  // If autoplay or a codec fails, continue straight to the playable cab.
  filmTimeout=setTimeout(skipFailedFilm,8000);
  wakeFilm.play().catch(skipFailedFilm);
}
function skipFailedFilm(){
  if(!arrival || wakeFilm.hidden)return;
  $('cab-caption').textContent='Counselor, you slept the whole way.';
  closeWakeFilm();
}
wakeFilm.onended=closeWakeFilm;
wakeFilm.onerror=skipFailedFilm;
$('skip-ride').addEventListener('click', finishArrival);
function finishArrival() {
  if(!arrival)return;
  closeWakeFilm();
  arrival = null;
  $('arrival').classList.add('hidden');
  renderer.setZoom(prefs.zoom);
  if (creatorMode === 'online') enterOnlineWorld();
  else startGame();
}

async function startGame() {
  const trip=++visitNumber,reveal=coverTrip();
  const show=await prepareRoom(state.zone);
  reveal();
  if(trip!==visitNumber)return;
  show();
  court = null;
  districtTrial.reset();kidsCourt.depart();
  visitorChair=null;
  watchReturnPos=null;
  localDinner = null;
  diningStageShown = '';
  leavingBooth = false;
  if (state.ethics <= 0 || state.runStatus === 'ended') { gameOver(); return; }
  if (docReviewActive(state)) dispatch({ type: 'doc_review_stop' }).catch(() => {});
  player = new Actor(state.pos.x, state.pos.y,
    playerLook(), { speed: PLAYER_BASE_SPEED });
  zone = currentZone();
  if (!online) zoneInst = instanceFor(state.zone, 0);
  if (!isWalkable(player.tileX, player.tileY)) {
    const y=player.tileY===8?7:10;
    state.pos=zone.id==='street' && [8,9].includes(player.tileY)&&isWalkable(player.tileX,y)
      ? {x:player.tileX,y} : {...zone.spawn};
    player.x=state.pos.x; player.y=state.pos.y;
  }
  buildNpcs();
  refreshHallway();
  if(routeGoal)guideTo(routeGoal);
  setZoneName(zoneTitle());
  refreshZoomTools();
  syncRoomAudio(true);
  updateQuickActions();
  updateHUD();
  refreshMailBadge();
  $('hud').classList.remove('hidden');
  inGame = true;
  tutorial.begin(state, !!online);
  if (!online) showChat('solo');
  greeting();
  dayCycle.reset();
  desk.tick();
  if (visitOnArrival && !online) {
    const stop = visitOnArrival;
    visitOnArrival = '';
    if (stop !== state.zone) {
      const [,name,activity] = CAMPUS[stop];
      showDialogue({
        name: 'The Judicial Dome · Mars campus',
        text: name + ' · ' + activity + '. Travel there now, or stay in ' + zoneTitle() + '?',
        choices: [{label: 'Visit ' + name, fn: () => travelTo(stop)}, {label: 'Stay here'}],
      });
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// Online firm: Cloudflare Access session, account-owned progress, and live
// presence of the other invited attorneys.
// ---------------------------------------------------------------------------
async function startOnline() {
  const button = $('btn-online');
  button.disabled = true;
  try {
    const session = await fetchSession();
    if (session.expired) { goToLogin(); return; }
    if (!session.ok) { toast(session.network ? 'The firm server is not reachable right now.' : 'The online firm is unavailable right now.'); return; }
    const transport = createAccountTransport({ onExpired: handleExpiredSession });
    configureProgress({ mode: 'online', transport, onDelivered: (delivered) => desk.handleDelivered(delivered) });
    online = { client: null, room: newRoom(), remotes: new Map(), status: 'offline', transport, email: session.data.email, board: [] };
    $('title-screen').classList.add('hidden');
    if (!session.data.hasCharacter || session.data.runStatus === 'ended') { openOnlineCreator(session.data.runStatus === 'ended'); return; }
    try {
      adoptAccountState(await transport.fetchState());
    } catch {
      toast('Could not load your online attorney. Try again in a moment.');
      backToTitle();
      return;
    }
    enterOnlineWorld();
  } finally { button.disabled = false; }
}

function openOnlineCreator(afterDisbarment = false) {
  creatorMode = 'online';
  const seed = readLocalSeed();
  pick = { ...normalizeAppearance(seed || {}), gender: seed?.gender || 'nonbinary', skin: seed ? seed.skin : 1 };
  $('c-name').value = seed?.name && seed.name !== 'Alex Barrister' ? seed.name : '';
  $('creator-online-note').classList.remove('hidden');
  $('btn-start').textContent = afterDisbarment ? 'Start a new attorney online' : 'Join the firm online';
  $('title-screen').classList.add('hidden');
  buildCreator();
  $('creator').classList.remove('hidden');
  if (afterDisbarment) toast('Your new attorney can hang your account’s paintings at home.');
}

function enterOnlineWorld() {
  if (!online) return;
  online.arriving=true;
  if (!ZONES[state.zone]) state.zone='lobby';
  zoneInst = 0; visiting = null; setHomeView(null);
  const spawn = currentZone().spawn;
  state.pos = { x: spawn.x, y: spawn.y };
  if (docReviewActive(state)) dispatch({ type: 'doc_review_stop' }).catch(() => {});
  online.client = createPresenceClient({ onMessage: onRoomMessage, onState: onRoomState });
  $('creator').classList.add('hidden');
  $('title-screen').classList.add('hidden');
  showChat('room');
  chatNotice('Room messages stay in this room. Justice Q&A reaches the whole firm. Players can save chat.');
  refreshMailBadge();
  setOnlineStatus('connecting', online.room);
  online.client.connect();
}

function leaveOnline() {
  if (!online) return;
  renderer.ownTag=null;
  $('firm-list').hidden=true;
  online.client?.close();
  online = null;
  visitNumber++;
  showChat(false); bubbles.clear();clearSpeech(); visiting = null; setHomeView(null);
  $('mail-badge').classList.add('hidden');
  configureProgress({ mode: 'solo', onDelivered: (delivered) => desk.handleDelivered(delivered) });
  hideOnlineStatus();
  creatorMode = 'solo';
  $('creator-online-note').classList.add('hidden');
  $('btn-start').textContent = 'Begin Your Career';
}

function backToTitle() {
  closeArgument?.();
  closeJusticeChat();
  inGame = false;
  guideTo(null);clearJusticeDrafts();
  stopWatchingTV();
  showChat(false);
  depo.cancel();
  setMusicZone('office');
  desk.close();
  stopDocumentReview(false);
  closeEmail();
  hideDialogue();
  $('panel').classList.add('hidden');
  $('creator').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('gameover').classList.add('hidden');
  leaveOnline();
  $('title-screen').classList.remove('hidden');
  refreshTitleButtons();
}

function handleExpiredSession() {
  if (!online) return;
  closeArgument?.();
  closeJusticeChat();
  online.client?.close();
  inGame = false;
  guideTo(null);clearJusticeDrafts();
  showChat(false);
  desk.close(); closeEmail(); $('panel').classList.add('hidden'); $('hud').classList.add('hidden');
  setOnlineStatus('expired');
  showDialogue({ name: 'Online session', text: 'Your sign-in expired. Sign in again with your invited email to keep working at the firm.',
    choices: [{ label: 'Sign in again', fn: goToLogin }, { label: 'Back to title', fn: backToTitle }] });
}

function onRoomState(status) {
  if (!online) return;
  if (status !== 'online' && justiceChat) {
    if (status === 'reconnecting' && justiceChat.reconnecting) justiceChat.reconnecting();
    else $('panel-close').click();
  }
  if (status !== 'online' && inGame) closeArgument?.();
  online.status = status;
  if(status!=='online'&&$('panel-body').querySelector('.dome-page,.tudor-art'))$('panel-close').click();
  setOnlineStatus(status, online.room);
  if (status !== 'online' && zone?.id === 'steakhouse' && myDinner()) {
    online.room.dining = [];
    player.activity = null;
    diningStageShown = '';
    leavingBooth = false;
    if ($('dialogue-name').textContent === DINING_SPEAKER) hideDialogue();
  }
  if (status === 'online') {
    online.awaitingSnapshot=true;
    online.client.resetStatus();
    lastStatusAt = 0;
  } else if (status === 'replaced' || status === 'full') {
    visitNumber++;
    inGame = false;
  guideTo(null);clearJusticeDrafts();
    showChat(false);
    activities.cleanup();desk.close(); closeEmail(); $('panel').classList.add('hidden'); $('hud').classList.add('hidden'); hideDialogue();
    showDialogue({ name: 'Online session',
      text: status === 'replaced' ? 'This attorney signed in from another tab or device, so this one stepped out of the firm.' : 'The firm is full right now (ten attorneys). Try again in a little while.',
      choices: [{ label: 'Back to title', fn: backToTitle }] });
  } else if (status === 'expired') {
    handleExpiredSession();
  }
}

function onRoomMessage(msg) {
  if (!online) return;
  if(msg.world&&msg.t==='snapshot'){
    dayCycle.share(msg.world);
    if(msg.world.first&&state.runStatus!=='ended'){
      state.zone='apartment';state.pos={...ZONES.apartment.spawn};
      if(!online.arriving){
        stopWatchingTV();depo.cancel();zone=ZONES.apartment;player.stop();
        Object.assign(player,state.pos);syncRoomAudio(true);updateQuickActions();
      }
    }
  }
  if(zone?.id==='conference_room'&&!state.deposition){
    if(msg.t==='table'){
      if(!msg.table && spectator?.pid!==msg.pid)return;
      const enteringParty=msg.table&&spectator?.table?.startedAt!==msg.table.startedAt;
      spectator=msg.table?{pid:msg.pid,table:msg.table}:null;
      if(msg.table?.paused||!msg.table){clearScene();bubbles.delete(msg.pid);}
      if(!msg.table)partyDeparture(buildNpcs);
      else if(enteringParty)buildNpcs();
      if(enteringParty&&!msg.table.paused)partyEntrance(()=>{});
      return;
    }
    if(['zone','left'].includes(msg.t)&&msg.pid===spectator?.pid){spectator=null;buildNpcs();clearScene();}
  }
  if(msg.t==='chat'&&msg.pid==='npc:claus'&&zone?.id==='law_school')voiceLesson(msg.lesson);
  if(msg.t==='student'&&zone?.id==='law_school'){
    if(msg.pid===online.room.me.pid){
      if(msg.seated)seatStudent(msg);
    }else{
      const r=remoteActor(msg.pid);
      if(r){
        r.actor.stop();
        const pose={x:msg.x,y:msg.y,activity:msg.seated?'sitting':null};
        Object.assign(r.record,pose);Object.assign(r.actor,pose);
      }
    }
    return;
  }
  if(msg.t==='practice'||msg.t==='court_floor')return districtTrial.receive(msg);
  if(msg.t==='debate')return justiceChat?.receive?.(msg);
  if(msg.t==='moot_error'){
    if(liveMoot)liveMoot.error(msg.message);
    else {
      // Another player can claim the lectern during the walk from the desk.
      if(attending && online.room.moot) closeArgument?.();
      toast(msg.message);
    }
    return;
  }
  const previousMoot = online.room.moot;
  const effects = applyRoomMessage(online.room, msg);
  for (const effect of effects) applyRoomEffect(effect);
  if(msg.t==='moot'||msg.t==='snapshot'){
    const moot = online.room.moot;
    if (inGame && previousMoot?.id !== moot?.id) {
      refreshStations(true);
      closeArgument?.refreshLive?.();
      if (moot && !moot.inputs && !closeArgument) toast(moot.name+' is at the lectern. Watch live at the Supreme Court of Mars.');
    }
    if (liveMoot) liveMoot.receive(moot);
    // A start or watch acknowledgement can arrive just after closing setup.
    else if (moot?.inputs && !previousMoot?.inputs) {
      online.client.send('moot',{op:moot.pid===online.room.me?.pid?'end':'leave',id:moot.id});
    }
  }
  if(msg.t==='hearing'||msg.t==='snapshot') {
    if (inGame && zone?.id==='courtroom') refreshStations(true);
    if (liveMoot && online.room.hearing) liveMoot.close();
    closeArgument?.refreshLive?.();
    joinAssignedHearing();
  }
}

function joinAssignedHearing() {
  if(!online || !inGame || zone?.id!=='courtroom' || closeArgument) return;
  const {hearing,me}=online.room;
  if(hearing?.seats.some(s=>s.pid===me?.pid))visitCourtDesk(null,true);
}

function remoteActor(pid) {
  const record = online.room.players[pid];
  if (!record) { online.remotes.delete(pid); return null; }
  let remote = online.remotes.get(pid);
  if (!remote) {
    remote = { pid, actor: new Actor(record.x, record.y, remoteLook(record), { speed: PLAYER_BASE_SPEED }), record, name: record.name, label: record.label };
    online.remotes.set(pid, remote);
  }
  remote.record = record; remote.name = record.name; remote.label = record.label;
  return remote;
}

function remoteLook(record) {
  const look = record.look || {};
  return appearanceLook({...look,name:record.name}, Array.isArray(look.equipped) ? look.equipped : []);
}

async function applyRoomEffect(effect) {
  switch (effect.type) {
    case 'painting_sold':
      refreshPaintings?.();
      break;
    case 'home':
      if (visiting?.unit === effect.unit) {
        setHomeView(effect.home);
        if(zone?.id==='apartment') {
          if(zone!==currentZone()){zone=currentZone();setZoneName(zoneTitle());buildNpcs();}
          syncRoomAudio();
          const pet=npcs.find(n=>n.def.id==='pet');
          if(pet)pet.actor.look=pet.def.look();
        }
      }
      break;
    case 'reset':
      refreshPaintings?.();
      if(online.awaitingSnapshot){
        online.awaitingSnapshot=false;
        if (visiting) { visiting=null;setHomeView(null);zone=currentZone(); }
        zoneInst=instanceFor(state.zone,0);
        if (online.arriving) {
          // Joining needs the spawn tile chosen after the room is ready.
          const firm=online;
          await startGame();
          if(online!==firm || !inGame || !firm.client.connected || firm.awaitingSnapshot)return;
          firm.arriving=false;
        }
        else if(zone?.id==='apartment'||zone?.id==='hallway') {refreshHallway();setZoneName(zoneTitle());buildNpcs();syncRoomAudio();updateQuickActions();}
        const at=visitorChair?watchReturnPos:{x:player.tileX,y:player.tileY};
        online.client.sendJoin(state.zone,at.x,at.y,zoneInst,zone.poolRoom);
        if(court?.gathered)online.client.send('recess',{active:true});
        justiceChat?.resume?.();
        districtTrial.resume();
        if(visitorChair)online.client.sendChair(visitorChair.x,visitorChair.y);
        sendLook();
        if(claimedDesk)online.client.sendSit(claimedDesk);
        if(student)online.client.sendStudent(student.x,student.y);
      }
      online.remotes.clear();
      for (const pid of Object.keys(online.room.players)) { const r = remoteActor(pid); if (r) r.actor.activity = r.record.activity; }
      applyDeskOccupancy();
      setOnlineStatus('online', online.room);
      break;
    case 'spawn':
    case 'teleport': {
      const r = remoteActor(effect.pid);
      if (!r) break;
      r.actor.look = remoteLook(r.record);
      r.actor.stop(); r.actor.x = r.record.x; r.actor.y = r.record.y; r.actor.activity = r.record.activity;
      if (zone?.id==='apartment' && r.record.zone===zone.id && r.record.inst===zoneInst) welcomeGuest();
      if (effect.type === 'spawn') setOnlineStatus('online', online.room);
      break;
    }
    case 'despawn':
      online.remotes.delete(effect.pid);
      setOnlineStatus('online', online.room);
      break;
    case 'walk': {
      const r = remoteActor(effect.pid);
      if (!r) break;
      const first = r.record.path[0];
      if (first && Math.hypot(r.actor.x - first.x, r.actor.y - first.y) > 2) { r.actor.x = first.x; r.actor.y = first.y; }
      r.actor.activity = null;
      r.actor.setPath(r.record.path.map((step) => ({ x: step.x, y: step.y })));
      break;
    }
    case 'pose': {
      const r = remoteActor(effect.pid);
      if (!r) break;
      r.actor.activity = r.record.activity;
      if (r.record.desk) { const seat = deskSeats()[r.record.desk]; if (seat) { r.actor.stop(); r.actor.x = seat.x; r.actor.y = seat.y; } }
      break;
    }
    case 'look': {
      const r = remoteActor(effect.pid);
      if (r) r.actor.look = remoteLook(r.record);
      break;
    }
    case 'desks':
      applyDeskOccupancy();
      break;
    case 'justice': {
      const entry=effect.exchange;
      const key=entry.pid+'/'+entry.requestId;
      online.exchanges??=new Set();
      if(online.exchanges.has(key))break;
      online.exchanges.add(key);
      if(online.exchanges.size>100)online.exchanges.delete(online.exchanges.values().next().value);
      const def=[...MARS_JUSTICES,...DISTRICT_VISITORS,...CHIEF_JUSTICES].find(j=>j.justiceId===entry.justiceId);
      if(!def)break;
      chatLine({name:entry.name+' → '+def.name,text:entry.question,mine:effect.mine});
      const speaker=def.name+(CHIEF_SOURCES[entry.justiceId]?' · Statue guide · ':' · Robot simulation · ')+(entry.stub?'Test':'AI')+(entry.mode==='analogy'?' · Hypothetical':'');
      const reply=spokenJusticeReply(entry);
      chatLine({name:speaker,text:reply,source:entry.source,references:entry.references});
      if(!effect.mine && !attending && !justiceChat && !dialogueOpen()){
        const member=npcs.find(n=>n.def.justiceId===def.justiceId);
        const present=()=>member && npcs.includes(member) && (member.def.talk==='chambers_justice'||court?.canTalk(member));
        if(!present())break;
        const previous=online.nextSpeech||0, start=Math.max(performance.now(),previous);
        online.nextSpeech=start+6500;
        setTimeout(()=>{
          if(!present()||justiceChat||dialogueOpen()||attending)return;
          const asker=online?.remotes.get(entry.pid)?.actor;
          if(asker)showSpeech('visitor-question',asker,entry.name,entry.question,2200);
          setTimeout(()=>{
            if(!present()||justiceChat||dialogueOpen()||attending)return;
            showSpeech('visitor-reply',member.actor,speaker,reply,4100);
          },2200);
        },start-performance.now());
      }
      break;
    }
    case 'chat':
      receiveChatLine(effect);
      break;
    case 'scene': {
      if (effect.mine) break;
      if (zone?.id === 'conference_room') {
        // A new turn supersedes unfinished speech, including on the observer's screen.
        // Continuation packets carry the delay measured from that same turn.
        if (state.deposition || spectator?.pid !== effect.pid) break;
        if (effect.lines[0]?.delayMs === 0) {
          clearScene();
          bubbles.delete(effect.pid);
        }
      }
      scheduleLines(effect.lines, effect.pid);
      sfx('chat');
      break;
    }
    case 'units':
      applyDeskOccupancy();refreshHallway();
      break;
    case 'ring':
      sfx('bell');
      showDialogue({ name: 'Doorbell', text: `${effect.name} is at your door.`,
        choices: [{ label: 'Let them in', fn: () => online?.client.sendAdmit(effect.pid, true) }, { label: 'Not now', fn: () => online?.client.sendAdmit(effect.pid, false) }] });
      break;
    case 'rung':
      if (!effect.home) toast('Nobody is home. Try again when they are in.');
      break;
    case 'admitted':
      if (!effect.ok) { toast(`${effect.host} is not receiving visitors right now.`); break; }
      visiting = { unit: effect.unit, host: effect.host };
      setHomeView(effect.home || { upgrades: [], pet: null });
      enterZone('apartment', null, effect.unit);
      toast(`${effect.host} lets you in.`);
      break;
    case 'evict':
      toast(`${effect.host} has stepped out, so you are back in the hallway.`);
      enterZone('hallway', { x: effect.x, y: effect.y }, effect.inst);
      break;
    case 'ack':
      if (effect.t === 'sit') {
        const prop = deskById(effect.deskId);
        if (prop && claimedDesk !== effect.deskId) seatAtDesk(prop);
      }
      break;
    case 'error':
      if (effect.code === 'full') onRoomState('full');
      else if (effect.code === 'dining') { diningStageShown = ''; toast(effect.detail); }
      else if (effect.code === 'chair') {
        if(visitorChair){stopWatchingTV();hideDialogue();}
        toast(effect.detail);
      }
      else if (effect.code === 'desk_taken') toast('Someone just took that desk.');
      else if (effect.code === 'rate') toast('Slow down a little.');
      else if (effect.code === 'bad_move') online.client.sendJoin(state.zone, player.tileX, player.tileY, zoneInst,zone.poolRoom);
      else if (effect.code === 'chat_rate') chatNotice('You are chatting too fast. Give it a few seconds.');
      else if (effect.code === 'locked' || (effect.code === 'bad_zone' && ['apartment', 'hallway'].includes(state.zone))) { toast('That door is locked.'); enterZone('lobby'); }
      break;
    default: break;
  }
}

// Brass nameplates and hover labels read from the room's desk registry.
function applyDeskOccupancy() {
  // Overflow residents can still open BarMail from the existing reading table.
  const table=ZONES.associates.props.find(p=>p.type==='readingtable');
  table.interact=online?.room.me?.suite?{action:'reading_table',label:'Work at the reading table',standAt:{x:table.x,y:table.y-1}}:null;
  for (const prop of deskProps()) {
    const holder = online ? deskOccupant(online.room, prop.deskId) : null;
    prop.occupant = holder ? (holder.pid === online.room.me?.pid ? state.name : holder.name) : (claimedDesk === prop.deskId ? state.name : null);
    const unit=(Number(prop.deskId[1])-1)*2+(prop.deskId[0]==='A'?1:2);
    const owner=online?.room.units[unit];
    prop.deskOwner = owner || '';
    prop.assignment=online?'Desk '+prop.deskId+' · '+(owner?owner+' · '+(prop.occupant?'Seated':'Away'):'Unassigned')+(holder?.label?' · '+holder.label:''):'';
    const seat=ZONES.associates.props.find(p=>p.forDesk===prop.deskId);
    seat.interact={label:()=>prop.interact.label(prop),action:'desk_chair'};
    prop.deskLabel = holder ? holder.label || '' : (claimedDesk === prop.deskId ? prefs.deskLabel : '');
  }
}

function sendLook() {
  if (!online?.client?.connected) return;
  online.client.sendLook(normalizeAppearance(state), state.apprenticeship.equipped);
}

function statusContext() {
  const panelOpen = !$('panel').classList.contains('hidden');
  return {
    reviewing: docReview.active,
    mailOpen: !$('email').classList.contains('hidden'),
    scenarioOpen: !!currentScenario,
    pack: state.practicePack,
    journalOpen: desk.isOpen() || (mailMode === 'writing' && !!writingTaskId),
    taskId: mailMode === 'writing' ? writingTaskId : null,
    rulesOpen: panelOpen && $('panel-title').textContent.includes('Rule Library'),
    seated: !!claimedDesk,
    activity: player?.activity || null,
    zone: state.zone,
    deposition: state.zone === 'conference_room' && state.deposition && !state.deposition.done ? state.deposition.mode : null,
  };
}

// Advance other attorneys' actors and publish our own status every two seconds.
function tickOnline(dt) {
  const remotes = [];
  for (const remote of online.remotes.values()) {
    remote.actor.riding=zone.id==='street'&&remote.record.riding&&!remote.actor.activity;
    remote.actor.speed=remote.actor.riding?rideSpeed(remote.actor.look.broom):PLAYER_BASE_SPEED;
    remote.actor.update(dt);
    if (remote.record.zone !== state.zone || (remote.record.inst || 0) !== zoneInst || !!remote.record.poolRoom!==!!zone.poolRoom) continue;
    if (zone.id==='conference_room' && !state.deposition && spectator?.pid===remote.pid) {
      // The presenter sits in a solid chair. Keep their walkable network
      // position intact so they can return there when the session ends.
      const actor = spectator.seated ??= new Actor(DEPO_SEAT.x, DEPO_SEAT.y);
      actor.look = remote.actor.look;
      actor.activity = 'sitting';
      remotes.push({...remote, actor});
    } else remotes.push(remote);
  }
  const t = performance.now();
  renderer.ownTag=online.room.me ? {name:state.name,flair:online.room.me.flair}:null;
  if(t-(online.lastRoster||0)>250){
    const me = rosterSelf();
    const changed = dockRoster(online.room,me,online.status==='online');
    if (changed && !$('panel').classList.contains('hidden') && $('panel-body').querySelector('.roster-table')) {
      renderRoster($('panel-body'),online.room,me);
    }
    online.lastRoster=t;
  }
  if (online.client?.connected && t - lastStatusAt > 2000) {
    lastStatusAt = t;
    online.client.sendStatus(deriveStatus(statusContext()));
  }
  return remotes;
}

function rosterSelf() {
  return {
    name:state.name, zone:zone.id, mansion:zone.mansion,poolRoom:zone.poolRoom, desk:claimedDesk,
    look:{...normalizeAppearance(state),equipped:state.apprenticeship.equipped},
  };
}

function openRoster() {
  if (!online) return;
  const body = openPanel('Who’s in the firm');
  renderRoster(body, online.room, rosterSelf());
}

// ---------------------------------------------------------------------------
// Game loop
// ---------------------------------------------------------------------------
let lastT = performance.now();
let lastStepAt = 0;
let rafId = 0, fallbackId = 0;

// Schedule the next frame via rAF, with a timer fallback so the game keeps
// running (at reduced rate) when the tab is occluded and rAF is suspended.
function schedule() {
  rafId = requestAnimationFrame(loop);
  fallbackId = setTimeout(() => {
    cancelAnimationFrame(rafId);
    loop(performance.now());
  }, 100);
}

function loop(frameNow) {
  clearTimeout(fallbackId);
  const dt = Math.min(0.05, (frameNow - lastT) / 1000);
  lastT = frameNow;

  if (arrival) {
    if(!wakeFilm.hidden){schedule();return;}
    const { passenger, traffic } = arrival;
    const done = arrival.update(dt);
    renderer.render(ZONES.street, passenger, [], null, frameNow / 1000, [], traffic.drawables());
    if (done || renderer.reducedMotion?.matches) {
      sfx('door');
      finishArrival();
    }
  } else if(online&&zone?.id==='jail'&&!$('gameover').classList.contains('hidden')){
    renderer.render(zone,player,npcs,null,frameNow/1000,[],[]);
  } else if (inGame) {
    tickMail(frameNow);
    dayCycle.tick(performance.now());
    // The hearing camera draws and advances these same actors. Do not run
    // the usual recess, navigation or billable-time loop under the hearing.
    if(attending || liveMoot){
      if (tutorial.active) tutorial.hide();
      if(online)tickOnline(0);
      schedule();
      return;
    }
    desk.tick();
    player.riding=zone.id==='street'&&hasBoard(state)&&state.riding&&!player.activity&&!state.fishing.cast;
    player.speed = (player.riding?rideSpeed(player.look.broom):PLAYER_BASE_SPEED) * movementMultiplier(state, now());
    player.update(dt);
    if (player.walking && !player.riding && frameNow - lastStepAt > 290) {
      lastStepAt = frameNow;
      sfx(player.look.boots ? 'heel' : 'step');
    }
    updateNpcs(dt);
    updateDocumentReview(now());
    trackBillableStudy(dt);
    state.pos = visitorChair ? {...watchReturnPos} : { x: player.tileX, y: player.tileY };
    const t = frameNow / 1000;
    const remotes = online ? tickOnline(dt) : [];
    traffic?.update(dt, (x, y) => (player.tileX === x && player.tileY === y) || remotes.some((remote) => remote.actor.tileX === x && remote.actor.tileY === y));
    renderer.speakerFrame=speakerFrame(justiceChat?$('panel-inner'):dialogueOpen()?$('dialogue'):null);
    renderer.tablePanel=$('dialogue').dataset.table ? $('dialogue').getBoundingClientRect() : null;
    renderer.bubbles = bubbles.size ? speechBubbles(remotes) : [];
    const courtEnv={zone,player,npcs,remotes,me:online?.room.me?.pid,walkable:isWalkable,view:renderer};
    const practice=kidsCourt.frame(courtEnv,dt)||districtTrial.frame(courtEnv,dt);
    if(practice){
      if(renderer.trialFrame){renderer.bubbles=[];renderer.speakerFrame=null;}
      renderer.render(zone,practice.player,practice.npcs,renderer.trialFrame?null:hover,t,practice.remotes);
    }else renderer.render(zone, player, npcs, hover, t, remotes, traffic ? traffic.drawables() : []);
    positionSpeech(renderer);
    positionDoors();
    projectRoute();
    if (tutorial.active) {
      if (overlayOpen() || dialogueOpen() || chatFocused() || (online && (online.status !== 'online' || online.awaitingSnapshot))) tutorial.hide();
      else tutorial.draw(zone, renderer);
    }
    drawClickFx(frameNow);
    drawMinimap(zone, player, isWalkable, remotes);
    updateHUD();
  }
  schedule();
}

// OSRS-style yellow X where you clicked, fading out.
function drawClickFx(frameNow) {
  if (!clickFx) return;
  const age = frameNow - clickFx.at;
  if (age > 500) { clickFx = null; return; }
  const ctx = renderer.ctx;
  const s = gridToScreen(clickFx.x, clickFx.y);
  const a = 1 - age / 500;
  renderer.applyWorldTransform(ctx);
  ctx.strokeStyle = `rgba(255,222,0,${a})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s.x - 7, s.y - 5); ctx.lineTo(s.x + 7, s.y + 5);
  ctx.moveTo(s.x + 7, s.y - 5); ctx.lineTo(s.x - 7, s.y + 5);
  ctx.stroke();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

window.addEventListener('beforeunload', () => {
  if (!inGame) return;
  dayCycle.tick(performance.now(),true);
  if (online) flushStudy({ beacon: true }); else save();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' || !inGame) return;
  stopJusticeGreeting();
  dayCycle.tick(performance.now(),true);
  if (online) flushStudy({ beacon: true }); else save();
});

configureProgress({ mode: 'solo', onDelivered: (delivered) => desk.handleDelivered(delivered) });
refreshTitleButtons();
document.documentElement.dataset.lawscapeReady = 'true';
schedule();

// The online firm only exists when this page is served by the LawScape
// Worker. GitHub Pages and file:// copies stay single-player.
if (serverPossible()) {
  detectServer().then((up) => {
    if (!up) return;
    serverFeatures = up;
    $('btn-online').classList.remove('hidden');
    $('online-note').classList.remove('hidden');
    const params = new URLSearchParams(location.search);
    if (params.get('online') === '1') {
      params.delete('online');
      history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`);
      startOnline();
    }
  });
}

// Debug hook (harmless in production; used by tests).
window.LS = {
  get state() { return state; },
  get player() { return player; },
  get zone() { return zone; },
  targetAt, isWalkable, renderer, enterZone, runAction,
  get npcs() { return npcs; },
  currentDifficulty: () => practiceInbox(state, ALL_MAIL_SCENARIOS).difficulty,
  billableStudyActive,
  formatBillableTime,
  openMoneybagsSafe,
  get docReview() { return { ...docReview }; },
  get inGame() { return inGame; },
  get online() { return online; },
  get claimedDesk() { return claimedDesk; },
};

// Another tab must not continue spending or reviving an out-of-date character.
window.addEventListener('storage', (event) => {
  if (event.key !== 'lawscape_save_v2' || !inGame || online) return;
  closeArgument?.();
  closeJusticeChat();
  inGame = false;
  guideTo(null);clearJusticeDrafts();
  stopWatchingTV();
  showChat(false);
  desk.close();
  stopDocumentReview(false);
  closeEmail();
  hideDialogue();
  $('panel').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
  refreshTitleButtons();
  toast('Your save changed in another tab. Continue to load the current character.');
});
