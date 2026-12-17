// Private account records in FirmRoom SQLite. No player save, character name,
// chat message, or WebSocket look can grant a permission.
import { AREA_FLAGS } from '../js/data/court-flags.js';
import { ALL_MAIL_SCENARIOS } from '../js/data/mail.js';
import { STUDY_CASES } from '../js/data/study-cases.js';
import { PRACTICE_PACKS } from '../js/data/practice-packs.js';
import { REGISTRY_EDITIONS } from '../js/data/registry-editions.js';

const DAY=86400000;
const jurisdictions=[...AREA_FLAGS.keys()].sort();
const packs=new Map(PRACTICE_PACKS.filter(p=>p.state).map(p=>[p.sourceType,p.label]));
const items=new Map();
for(const s of [...ALL_MAIL_SCENARIOS,...STUDY_CASES]){
  // Only exact local packs qualify. Never infer authority from a citation.
  const area=packs.get(s.sourceType) || (s.sourceType==='canada-style'?s.jurisdiction:null);
  if(!area||area!==s.jurisdiction||!jurisdictions.includes(area))continue;
  const {revision,edition}=REGISTRY_EDITIONS[s.id];
  items.set(s.id,{id:s.id,area,subject:s.subject,revision,graded:!s.studyOnly,question:{...s,edition}});
}

export function installRegistry(sql){
  sql.exec(`CREATE TABLE IF NOT EXISTS licenses(
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, area TEXT NOT NULL, status TEXT NOT NULL,
    updated INTEGER NOT NULL, expires INTEGER, visible INTEGER DEFAULT 0,
    applicant TEXT, reference TEXT, contact TEXT, note TEXT, UNIQUE(owner,area))`);
  // Key by the approval, never by a character name, email or a raw visit.
  sql.exec('CREATE TABLE IF NOT EXISTS visitor_signatures (license TEXT PRIMARY KEY)');
  sql.exec("CREATE TRIGGER IF NOT EXISTS clear_signature AFTER UPDATE OF status ON licenses WHEN NEW.status!='approved' BEGIN DELETE FROM visitor_signatures WHERE license=OLD.id; END");
  sql.exec(`CREATE TABLE IF NOT EXISTS audits(
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, area TEXT NOT NULL, question TEXT NOT NULL,
    revision TEXT NOT NULL, verdict TEXT NOT NULL, reason TEXT NOT NULL, citation TEXT NOT NULL,
    submitted INTEGER NOT NULL, decision TEXT DEFAULT 'pending', decided INTEGER,
    UNIQUE(owner,question,revision))`);
  sql.exec('CREATE INDEX IF NOT EXISTS audit_queue ON audits(decision, submitted)');
}
export function expireCredentials(sql,now){
  sql.exec(`UPDATE licenses SET status='expired',visible=0,updated=?,expires=NULL,applicant=NULL,reference=NULL,contact=NULL,note=NULL
    WHERE expires IS NOT NULL AND expires<=?`,now,now);
}
export function visitorLedger(sql,now) {
  return sql.exec(`SELECT DISTINCT area FROM licenses JOIN visitor_signatures ON licenses.id=visitor_signatures.license
    WHERE status='approved' AND expires>? ORDER BY area`,now).toArray()
    .map(r=>r.area).filter(area=>AREA_FLAGS.has(area));
}
export function nextExpiry(sql){
  return sql.exec('SELECT MIN(expires) AS at FROM licenses').toArray()[0]?.at;
}
export function publicFlair(sql,owner,now){
  return sql.exec("SELECT area FROM licenses WHERE owner=? AND status='approved' AND expires>? AND visible=1 ORDER BY area",owner,now).toArray().map(r=>r.area);
}
function value(raw,max){
  return typeof raw==='string' && raw.length<=max ? raw.trim():'';
}
const denied=(message='You do not have permission for that request.')=>({ok:false,message});
const summary=({question,...meta})=>meta;

export function registryAction(sql,{owner,email,admin,enabled,applicant,atBar=false},a,now){
  const rows=(stmt,...args)=>sql.exec(stmt,...args).toArray();
  const area=value(a.area,90);
  const own=()=>rows('SELECT id,area,status,updated,expires,visible,note,EXISTS(SELECT 1 FROM visitor_signatures WHERE license=licenses.id) AS signed FROM licenses WHERE owner=? ORDER BY area',owner);
  const approved=()=>own().filter(r=>r.status==='approved'&&r.expires>now);
  const allowed=item=>item&&approved().some(r=>r.area===item.area);
  const overview=()=>({ok:true,admin,enabled,jurisdictions,licenses:own()});
  if(a.op==='overview')return overview();
  if(a.op==='ledger')return {ok:true,areas:visitorLedger(sql,now)};
  if(a.op==='sign_ledger'){
    const row=approved().find(r=>r.id===a.id);
    if(!row||typeof a.signed!=='boolean')return denied();
    if(a.signed){
      if(!atBar)return denied('Visit the State Bar of Mars to sign the ledger.');
      sql.exec('INSERT OR IGNORE INTO visitor_signatures(license) VALUES(?)',row.id);
    }else sql.exec('DELETE FROM visitor_signatures WHERE license=?',row.id);
    return overview();
  }
  if(a.op==='email_review'||a.op==='submit_license'){
    if(!enabled)return denied('License review is closed.');
    if(a.op==='email_review'){
      if(!admin||!applicant)return denied();
      owner=applicant.owner;email=applicant.email;
    }else if(admin)return denied('A separate reviewer is required.');
    const name=value(a.name,90),ref=value(a.reference,300);
    if(a.consent!==true || !name || !ref || !jurisdictions.includes(area))return denied('Check the name, jurisdiction, register reference and consent.');
    if(own().some(r=>r.area===area&&['approved','pending'].includes(r.status)))return denied('A request or approval already exists.');
    sql.exec(`INSERT INTO licenses(id,owner,area,status,updated,expires,applicant,reference,contact)
      VALUES(?,?,?,'pending',?,?,?,?,?) ON CONFLICT(owner,area) DO UPDATE SET
      id=excluded.id,status='pending',updated=excluded.updated,expires=excluded.expires,visible=0,
      applicant=excluded.applicant,reference=excluded.reference,contact=excluded.contact,note=NULL`,
      crypto.randomUUID(),owner,area,now,now+30*DAY,name,ref,email);
    return overview();
  }
  if(a.op==='withdraw'||a.op==='display'){
    const r=own().find(row=>row.id===a.id);
    if(!r)return denied();
    if(a.op==='display'){
      if(r.status!=='approved'||r.expires<=now||typeof a.visible!=='boolean')return denied();
      sql.exec('UPDATE licenses SET visible=? WHERE id=?',Number(a.visible),r.id);
    }else sql.exec("UPDATE licenses SET status='withdrawn',visible=0,expires=NULL,updated=?,applicant=NULL,reference=NULL,contact=NULL,note=NULL WHERE id=?",now,r.id);
    return overview();
  }
  if(a.op==='queue'){
    const areas=new Set(approved().map(r=>r.area));
    const mine=rows('SELECT question,revision,decision,decided FROM audits WHERE owner=? ORDER BY submitted DESC',owner);
    return {ok:true,items:[...items.values()].filter(item=>areas.has(item.area)).map(item=>{
      const prior=mine.find(r=>r.question===item.id);
      return {...summary(item),status:!prior?'open':prior.revision===item.revision?prior.decision:'recheck',reviewed:prior?.decided};
    })};
  }
  if(a.op==='question'||a.op==='audit'){
    const item=items.get(a.id);
    if(!allowed(item))return denied();
    if(a.revision!==item.revision)return denied('This revision has changed. Reopen the queue.');
    if(a.op==='question')return {ok:true,item};
    const reason=value(a.reason,1800),citation=value(a.citation,500);
    if(!reason||!citation||!['confirm','flag','correction'].includes(a.verdict))return denied('Include a reason and a citation.');
    if(rows('SELECT id FROM audits WHERE owner=? AND question=? AND revision=?',owner,item.id,item.revision).length)return denied('Already submitted for this edition.');
    sql.exec('INSERT INTO audits(id,owner,area,question,revision,verdict,reason,citation,submitted) VALUES (?,?,?,?,?,?,?,?,?)',
      crypto.randomUUID(),owner,item.area,item.id,item.revision,a.verdict,reason,citation,now);
    return {ok:true};
  }
  if(!admin||!enabled)return denied();
  if(a.op==='admin'){
    const requests=rows("SELECT id,area,status,applicant,contact,reference,updated,expires FROM licenses WHERE status IN ('pending','approved') ORDER BY updated");
    const audits=rows("SELECT id,area,question,revision,verdict,reason,citation,submitted FROM audits WHERE decision='pending' ORDER BY submitted LIMIT 80")
      .map(r=>({...r,stale:items.get(r.question)?.revision!==r.revision}));
    return {ok:true,requests,audits};
  }
  const id=value(a.id,64);
  if(a.op==='decide'){
    const r=rows('SELECT * FROM licenses WHERE id=?',id)[0];
    if(!r||r.owner===owner||r.expires<=now)return denied();
    const choice=a.decision;
    if(r.status==='approved'?choice!=='revoked':r.status!=='pending'||!['approved','clarify','declined'].includes(choice))return denied();
    if(choice==='approved'&&(a.eligible!==true||a.contactVerified!==true))return denied('Verify current eligibility and control of an independent contact.');
    const note=value(a.note,350);
    if(choice==='clarify'&&!note)return denied('Explain which details to clarify.');
    sql.exec('UPDATE licenses SET status=?,updated=?,expires=?,visible=0,applicant=NULL,reference=NULL,contact=NULL,note=? WHERE id=?',
      choice,now,choice==='approved'?now+365*DAY:null,note,id);
    return {ok:true};
  }
  if(a.op==='inspect'||a.op==='resolve'){
    const r=rows("SELECT * FROM audits WHERE id=? AND decision='pending'",id)[0];
    if(!r)return denied();
    const item=items.get(r.question);
    const stale=!item||item.revision!==r.revision;
    if(a.op==='inspect')return {ok:true,stale,item:stale?null:item};
    if(!stale&&!['accepted','declined'].includes(a.decision))return denied();
    sql.exec('UPDATE audits SET decision=?,decided=? WHERE id=?',stale?'recheck':a.decision,now,id);
    return {ok:true,stale};
  }
  return denied();
}
