import { REGISTRY_EDITIONS } from '../data/registry-editions.js';
import { caseRules } from '../data/collections.js';
import { apiFetch } from '../online/client.js';

const privacy='Only the developer sees the name, official register reference and sign-in email. Submit no documents, client data or contact details. Pending evidence expires in 30 days. A decision or withdrawal deletes the evidence from the active register. We keep account-linked status, dates and review history. Approval lasts one year. Public flair starts off.';
const date=ms=>new Date(ms).toLocaleDateString();

export async function registryDesk({page,card,add,button,link,online,onDispose}){
  let current=true,screen=0;
  function view(title,copy){
    const box=page('Attorney Registry','PRIVATE  /  SIGNED-IN ACCOUNT',title,copy);
    current=true;
    onDispose(()=>{current=false;screen++;box.replaceChildren();});
    return box;
  }
  const welcome=view('Verification desk',online()?'Checking your permissions…':'Verification and question review are available in the invite-only online firm. Sign in from the title screen and visit this desk. Solo play collects no proof.');
  if(!online())return;
  async function call(op,fields={}){
    const requestedOn=screen;
    const {data,expired}=await apiFetch('api/registry',{method:'POST',body:{op,...fields},timeoutMs:12000});
    if(!current||screen!==requestedOn)throw new Error('Registry view changed. Refresh to see the latest status.');
    if(!data?.ok)throw new Error(data?.message||(expired?'Please sign in again.':'Registry unavailable. Try again later.'));
    return data;
  }
  function input(parent,label,max,tag='input'){
    const field=add(parent,'label',label);const el=add(field,tag);el.autocomplete='off';el.maxLength=max;
    el.spellcheck=false;return el;
  }
  function check(parent,label){
    const tag=add(parent,'label');const field=add(tag,'input');field.type='checkbox';tag.append(' '+label);return field;
  }
  async function overview(){
    const data=await call('overview');
    const box=view('Your jurisdictions',privacy);
    if(!data.enabled)add(box,'p','Intake is closed until the firm configures a verification officer.');
    if(data.admin)button(box,'Developer review desk',admin,'primary');
    for(const r of data.licenses){
      const row=card(box,r.area+' · '+r.status,'Updated '+date(r.updated)+(r.expires?' · Expires '+date(r.expires):'')+(r.note?' · '+r.note:''));
      if(r.status==='approved')add(row,'p','Private approval ID · '+r.id);
      if(r.status==='approved')button(row,r.visible?'Hide flair':'Show flair to the firm',async()=>{await call('display',{id:r.id,visible:!r.visible});await overview();});
      if(['pending','approved','clarify'].includes(r.status))button(row,'Withdraw '+r.area,async()=>{
        const confirm=view('Withdraw '+r.area+'?','This removes permission and any public label immediately.');
        button(confirm,'Confirm withdrawal',async()=>{await call('withdraw',{id:r.id});await overview();});
        button(confirm,'Keep',overview);
      });
    }
    if(data.licenses.some(r=>r.status==='approved'))button(box,'Audit local questions',queue,'primary');
    if(data.enabled&&!data.admin)button(box,'Request one jurisdiction',()=>{
      const form=view('License details',privacy);
      const select=add(form,'select');select.setAttribute('aria-label','Licensing jurisdiction');
      for(const j of data.jurisdictions)add(select,'option',j);
      const name=input(form,'Name on register',90);
      const ref=input(form,'Official register reference or license number',130);
      button(form,'Preview privately',()=>{
        const request={area:select.value,name:name.value.trim(),reference:ref.value.trim()};
        if(!request.name||!request.reference)throw new Error('Fill in both fields first.');
        const confirm=view('Check your request',privacy);
        card(confirm,request.area,request.name+' · '+request.reference);
        const consent=check(confirm,'I consent to private verification and the retention terms above.');
        button(confirm,'Submit to developer',async()=>{await call('request',{...request,consent:consent.checked});await overview();},'primary');
        button(confirm,'Discard',overview);
      });
    });
    button(box,'Refresh',overview);
  }
  function facts(box,item){
    const s=item.question;
    card(box,item.area+' · '+(item.graded?'Scored':'Ungraded')+' · Revision '+item.revision,s.subject+'\n'+s.body);
    for(const c of s.choices)card(box,c.grade,c.text+'\n'+c.why);
    card(box,s.rule,s.explanation);
    if(s.sourceNote)add(box,'p',s.sourceNote);
    if(s.sourceUrl)link(box,'Publisher source ↗',s.sourceUrl);
    if(s.edition)add(box,'p',s.edition);
    if(REGISTRY_EDITIONS[item.id]?.revision!==item.revision){
      add(box,'p','Your local sources have changed. Refresh the game before reviewing.');return false;
    }
    for(const {rule} of caseRules(s)){
      const d=add(box,'details');add(d,'summary',rule.number+' · '+rule.title);add(d,'p',rule.text);
    }
    return true;
  }
  async function queue(){
    const {items}=await call('queue');
    const box=view('Question audits','A submission goes to the developer for review. It cannot change the live answer or earlier scores.');
    if(!items.length)add(box,'p','There are no matching local questions yet.');
    for(const q of items){
      button(box,q.area+' · '+q.subject+' · '+q.status+(q.reviewed?' · '+date(q.reviewed):''),async()=>{
        const request={id:q.id,revision:q.revision};
        const {item}=await call('question',request);
        const detail=view('Review · '+q.status,'Keep your comments limited to the content. No personal or client details.');
        if(facts(detail,item)&&['open','recheck'].includes(q.status)){
          const reason=input(detail,'Reason or proposed correction',1800,'textarea'),citation=input(detail,'Authority and pinpoint citation',500);
          for(const [verdict,title] of [['confirm','Confirm'],['flag','Flag'],['correction','Suggest correction']])
            button(detail,title,async()=>{await call('audit',{...request,verdict,reason:reason.value,citation:citation.value});await queue();});
        }
        button(detail,'Back to queue',queue);
      });
    }
    button(box,'My jurisdictions',overview);
  }
  async function admin(){
    const {requests,audits}=await call('admin');
    const box=view('Developer review','Verify current standing with the regulator. Confirm control through a contact independently obtained from the regulator. Match the signed-in account to the applicant.');
    for(const r of requests){
      const row=card(box,r.area+' · '+r.status+' · '+date(r.updated),r.status==='pending'?[r.applicant,r.reference,r.contact].join(' · '):'Approval '+r.id+' · Recheck by '+date(r.expires));
      const eligible=r.status==='pending'&&check(row,'Current eligibility verified');
      const contact=r.status==='pending'&&check(row,'Independent contact verified');
      const note=input(row,'Decision note to applicant · omit proof',350);
      for(const [decision,title] of r.status==='approved'?[['revoked','Revoke approval']]:[['approved','Approve for one year'],['clarify','Request clarification'],['declined','Decline']])
        button(row,title,async()=>{await call('decide',{id:r.id,decision,eligible:!!eligible.checked,contactVerified:!!contact.checked,note:note.value});await admin();});
    }
    for(const audit of audits){
      button(box,audit.area+' · '+audit.question+' · '+audit.verdict+' · '+date(audit.submitted),async()=>{
        const {item,stale}=await call('inspect',{id:audit.id});
        const detail=view('Content decision','An accepted suggestion still needs a separate edit, review and release.');
        if(item&&!facts(detail,item)){button(detail,'Back',admin);return;}
        card(detail,audit.verdict+' · '+audit.revision,audit.reason+'\n'+audit.citation);
        for(const decision of stale?['recheck']:['accepted','declined'])
          button(detail,decision==='recheck'?'Stale · Return for recheck':decision==='accepted'?'Accept for editing':'Decline',async()=>{await call('resolve',{id:audit.id,decision});await admin();});
        button(detail,'Back',admin);
      });
    }
    button(box,'Return to registry',overview);
  }
  try{await overview();}catch(e){if(current)add(welcome,'p',e.message);}
}
