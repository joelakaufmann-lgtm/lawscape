import { seatChange } from '../js/data/jury-pool.js';
import { COURT_VERSION, courtRoles, mockTurn, newPractice, decide, districtFloor } from '../js/data/mock-court.js';
import { PROTOCOL_VERSION } from '../js/online/protocol.js';
import { JURY_FOCUS } from '../js/data/jury.js';

const GRACE=30000, EXPIRE=20*60*1000;
function emit(fx,conn,data){
  fx.unicast.push({cid:conn.cid,msg:{v:PROTOCOL_VERSION,t:'practice',zone:conn.zone,...data}});
}
function roleOf(caseFile,pid){
  return courtRoles[caseFile.state.zone].find(role=>caseFile.roles[role]===pid)||
    (caseFile.gallery.includes(pid)?'watch':null);
}
// The room is visible before a player opens the gallery. Send only blocking
// and presence, scoped to this courtroom. Never expose a private rehearsal.
export function sendCourtFloor(room,fx,c,file=room.practices?.[c.zone]){
  if(!c.joined||c.zone!=='district_court'||c.ended||c.hearing)return;
  const data=file?{session:file.id,state:districtFloor(file.state),roles:file.roles,
    gallery:file.gallery,entered:file.entered}:{closed:true};
  fx.unicast.push({cid:c.cid,msg:{v:PROTOCOL_VERSION,t:'court_floor',zone:c.zone,...data}});
}
function publish(room,fx,file,only=null){
  for(const c of room.conns.values()){
    if(!c.joined||c.zone!==file.state.zone||c.hearing||c.ended||only&&c!==only)continue;
    const role=roleOf(file,c.pid);
    if(!role){sendCourtFloor(room,fx,c,file);continue;}
    emit(fx,c,{role,session:file.id,state:file.state,roles:file.roles,away:file.away,gallery:file.gallery,entered:file.entered});
  }
}
function changed(room,fx,file){
  room.practiceDirty=true;
  publish(room,fx,file);
}
// Only the host of this completed record may convene a shared panel.
export function juryFile(room, conn, session, now) {
  const file = room.practices?.district_court;
  if (!file || file.id !== session || file.state.step !== 'gap' || file.state.panel?.adjourned || file.state.jury ||
      file.state.at + EXPIRE <= now || !conn?.joined || conn.zone !== 'district_court' ||
      conn.ended || conn.hearing || conn.pid !== (file.roles.da || file.roles.defense)) return null;
  return file;
}
export function publishDiscussion(room, fx, conn, session, jury, now) {
  const file = juryFile(room,conn,session,now);
  if (!file) return false;
  file.state = {...file.state, jury, at:now};
  changed(room,fx,file);
  return true;
}
function finish(room,fx,file){
  for(const c of room.conns.values())if(c.zone===file.state.zone){
    if(roleOf(file,c.pid))emit(fx,c,{closed:true});
    else sendCourtFloor(room,fx,c,null);
  }
  delete room.practices[file.state.zone];room.practiceDirty=true;
}
export function leavePractice(room,fx,conn,now,disconnected=false){
  const file=room.practices?.[conn.zone];
  if(!file)return;
  const role=roleOf(file,conn.pid);
  if(!role)return;
  if(file.entered)delete file.entered[conn.pid];
  if(role==='watch')file.gallery[file.gallery.indexOf(conn.pid)]=null;
  else if(disconnected)file.away[role]=now+GRACE;
  else {delete file.roles[role];delete file.away[role];}
  if(!disconnected)emit(fx,conn,{closed:true});
  if(!Object.keys(file.roles).length)return finish(room,fx,file);
  changed(room,fx,file);
}
export function sweepPractices(room,fx,now){
  for(const file of Object.values(room.practices||{})){
    if(file.state.version!==COURT_VERSION||file.state.at+EXPIRE<=now){finish(room,fx,file);continue;}
    let expired=false;
    // An isolate restart can interrupt a socket without delivering its close.
    for(const [role,pid] of Object.entries(file.roles)){
      if(!file.away[role]&&![...room.conns.values()].some(c=>c.pid===pid&&c.zone===file.state.zone)){
        file.away[role]=now+GRACE;expired=true;
      }
    }
    file.gallery.forEach((pid,i)=>{
      if(pid&&![...room.conns.values()].some(c=>c.pid===pid&&c.zone===file.state.zone)){
        file.gallery[i]=null;if(file.entered)delete file.entered[pid];expired=true;
      }
    });
    for(const [role,until] of Object.entries(file.away))if(until<=now){
      if(file.entered)delete file.entered[file.roles[role]];
      delete file.roles[role];delete file.away[role];expired=true;
    }
    if(!Object.keys(file.roles).length)finish(room,fx,file);
    else if(expired)changed(room,fx,file);
  }
}
export function practiceMessage(room,fx,conn,msg,now){
  const {zone,pid}=conn, roles=courtRoles[zone];
  const reject=message=>{emit(fx,conn,{error:message});return fx;};
  if(!roles||!conn.joined||conn.hearing||conn.ended)return reject('Enter the practice courtroom first.');
  if(msg.version!==COURT_VERSION)return reject('Reload to use this version of the case.');
  room.practices??={};
  sweepPractices(room,fx,now);
  let file=room.practices[zone];
  const role=file&&roleOf(file,pid);
  if(msg.op==='host'){
    if(file)return reject('A hearing is already in progress. Join or watch it.');
    let state;
    try{state=newPractice(zone,msg.judge,now);}catch{return reject('Select a visiting judge.');}
    file={id:zone+'-'+now+'-'+conn.cid,state,roles:{[roles[0]]:pid},away:{},gallery:Array(8).fill(null),entered:{[pid]:now}};
    room.practices[zone]=file;
  }else if(!file)return reject('No active hearing in this room. You can host one.');
  else if(['join','watch','resume'].includes(msg.op)){
    if(role){delete file.away[role];}
    else if(msg.op==='watch'){
      const index=file.gallery.indexOf(null);
      if(index<0)return reject('Every gallery seat is taken.');
      file.gallery[index]=pid;
    }else if(msg.op==='join'){
      const free=roles.find(r=>!file.roles[r]);
      if(!free)return reject('Both counsel seats are taken. Join the gallery.');
      file.roles[free]=pid;
    }else return reject('Your reservation expired.');
    file.entered??={};
    if(!file.entered[pid])file.entered[pid]=now;
  }else{
    if(!role||msg.session!==file.id)return reject('Rejoin the current hearing.');
    if(msg.op==='leave'){leavePractice(room,fx,conn,now);return fx;}
    // Closing the transcript releases the avatar, while preserving the
    // player's place in the case. Normal movement remains authoritative.
    if(msg.op==='roam'&&zone==='district_court'){
      file.entered??={};file.entered[pid]=null;changed(room,fx,file);return fx;
    }
    if(role==='watch')return reject('The gallery cannot direct testimony.');
    if(msg.op==='panel'){
      if(msg.rev!==file.state.rev){publish(room,fx,file,conn);return fx;}
      if(msg.move==='alternate' && pid!==(file.roles.da||file.roles.defense))return reject('Only the host may simulate a late conflict.');
      const next=seatChange(file.state,msg.move,role,now);
      if(!next)return reject('That jury action is unavailable.');
      file.state=next;
      changed(room,fx,file);
      return fx;
    }
    if(msg.op==='jury'){
      if(typeof msg.focus!=='string'||!Object.hasOwn(JURY_FOCUS,msg.focus)||
         !publishDiscussion(room,fx,conn,msg.session,{focus:msg.focus,chair:null},now))
        return reject('Only the host may convene a jury after closing the record.');
      return fx;
    }
    if(msg.op==='end'){
      if(file.roles[roles[0]]&&role!==roles[0])return reject('Only the presiding host may adjourn.');
      finish(room,fx,file);return fx;
    }
    const turn=mockTurn(file.state);
    if(msg.rev!==file.state.rev){
      // A lost acknowledgement is safe to retry. Never re-apply the choice.
      publish(room,fx,file,conn);return fx;
    }
    const substitute=msg.op==='substitute'&&turn.turn&&!file.roles[turn.turn];
    if(!substitute&&(msg.op!=='move'||role!==turn.turn))return reject('Wait for counsel or for the reconnection period to end.');
    const next=decide(file.state,substitute?turn.turn:role,msg.rev,substitute?turn.options[0][0]:msg.move,now);
    if(!next)return reject('That move is unavailable.');
    file.state=next;
  }
  changed(room,fx,file);
  return fx;
}
