import { ZONES } from './world/zones.js';
import { MARS_JUSTICES, DISTRICT_VISITORS } from './data/mars-court.js';

import { DEPOSITION_FILE_IDS, depositionRoles } from './deposition.js';

const roles={
  marshal:'Custody officer',courier17:'Courier drone',da_secretary:'DA secretary',clerk:'Bar registrar',
  john_adams:'Defense counsel',preet_bharara:'District Attorney',sales0:'Sales',sales1:'Sales',sales2:'Sales',
  moneybags:'Chief executive',larry:'Chief technology officer',builder0:'Chassis fitter',builder1:'Arm technician',
  builder2:'Head technician',juris_barber:'Barber',secretary:'Secretary',paralegal:'Paralegal',jim:'Managing partner',
  linda:'Partner',sidebar_host:'Bartender',dc_tech:'Facilities technician',
  tailor:'Tailor',claus:'Ethics professor',pix:'Camera operator',iris:'Correspondent',
  district_clerk:'District Clerk',district_reporter:'Court reporter',derek_balam:'Bailiff',grill_waiter:'Server',
  benson_defend:'Rover Driver',mara_calder:'Mining supervisor',depo_reporter:'Court reporter',
  defender_clerk:'Law clerk',prosecutor_clerk:'Law clerk',butler:'Personal butler',pet:'Companion'};
const registry=new Map();
function register(def,room){
  const id=def.justiceId||def.id;
  if(!id||['depo_witness','depo_counsel'].includes(id))return;
  if(!registry.has(id))registry.set(id,{id,name:def.name?.split?.(/ · |, /)[0]||def.name,look:def.look,role:def.justiceId?'Judicial robot':roles[id]||def.talk?.replaceAll('_',' ')||'Resident',rooms:[]});
  if(!registry.get(id).rooms.includes(room))registry.get(id).rooms.push(room);
}
for(const [key,room] of Object.entries(ZONES))for(const def of room.npcs||[])register(def,key);
for(const justice of MARS_JUSTICES)for(const key of ['courtroom','supreme_chambers','great_hall','steakhouse','law_library'])register(justice,key);
const tableParties=new Map();
for(const id of DEPOSITION_FILE_IDS)for(const mode of ['defend','take']){
  const {witness,counsel}=depositionRoles({id,mode});
  const witnessId=id==='benson'?'benson_defend':'witness_'+id+(witness.name===depositionRoles({id,mode:'defend'}).witness.name?'':'_take');
  const lawyerId='counsel_'+id;
  register({id:witnessId,name:witness.name,look:witness.look,talk:'Witness'},'conference_room');
  register({id:lawyerId,name:counsel.name,look:counsel.look,talk:'Opposing counsel'},'conference_room');
  tableParties.set(id+mode,[witnessId,lawyerId,'depo_reporter']);
}
export function meetTable(player,ctx){
  const s=player.deposition;
  if(s?.turn===0&&player.zone==='conference_room')
    for(const id of tableParties.get(s.id+s.mode)||[])encounter(player,{id},ctx);
}
registry.get('prosecutor_clerk').rooms.push('attorneys_lobby');
for(const id of ['tailor','moneybags','preet_bharara','john_adams',...DISTRICT_VISITORS.map(d=>d.justiceId)])
  registry.get(id).rooms.push('district_court');
for(const id of ['linda','pix'])registry.get(id).rooms.push('courtroom');
export const residents=[...registry.values()];
export function encounter(player,{id},{now}){
  const person=registry.get(id);
  if(!person?.rooms.includes(player.zone)||player.guestVisit)throw Error('Meet this resident in person.');
  player.met??={};
  const first=player.met[id]?.first??now;
  player.met[id]={first,place:player.zone};
  return {id};
}
