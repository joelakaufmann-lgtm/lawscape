import { REGISTRY_EDITIONS } from '../data/registry-editions.js';
import { caseRules } from '../data/collections.js';
import { FIRST_VISITS, AREA_FLAGS, visitorAreas } from '../data/court-flags.js';
import { apiFetch } from '../online/client.js';

const privacy='Only the developer sees the name, official register reference and sign-in email. Please leave out documents and client data. Pending evidence expires in 30 days. A decision or withdrawal deletes the evidence from the active register. We keep account-linked status, dates and review history. These limits apply to the game register. Email stays in the developer’s mailbox. Approval lasts one year. Your jurisdiction appears on your name tag only if you opt in.';
const date=ms=>new Date(ms).toLocaleDateString();

export async function registryDesk({page,card,add,button,link,online,onDispose,publicSources},openLedger=false){
  let current=true,screen=0;
  function view(title,copy){
    const box=page('State Bar of Mars','A.D.A.  /  LICENSING DESK',title,copy);
    current=true;
    onDispose(()=>{current=false;screen++;box.replaceChildren();});
    return box;
  }
  function ledger(){
    const box=view('Visitor ledger','The flags welcome everyone. The ledger shows the states represented by our multiplayer visitors.');
    const sheet=add(box,'section',null,'visitor-sheet');
    add(sheet,'h4',FIRST_VISITS.players+' players · '+FIRST_VISITS.areas.length+' jurisdictions');
    add(sheet,'p','One player reported two states. The ledger records visits to LawScape, regardless of licensing status.');
    const list=add(sheet,'ul');
    for(const area of FIRST_VISITS.areas){
      const item=add(list,'li');
      const flag=add(item,'img');flag.alt='';flag.src='assets/mars/flags/'+AREA_FLAGS.get(area)[0]+'.png';
      add(item,'span',area);
      add(item,'small','United States');
    }
    button(box,'Attorney registry',()=>registryDesk({page,card,add,button,link,online,onDispose,publicSources}));
    if(online())button(box,'Signed visits',signedVisits);
  }
  async function signedVisits(){
    const box=view('Signed visits','Jurisdictions shared by approved attorneys during a visit to this room. Each appears once. These signatures are separate from the four players in the visitor ledger.');
    const sheet=add(box,'section',null,'visitor-sheet');
    add(sheet,'h4','Signed at the Bar');
    const status=add(sheet,'p','Checking signatures…');
    status.setAttribute('role','status');
    button(box,'Manage my entry',overview,'primary');
    button(box,'Visitor ledger',ledger);
    try{
      const areas=visitorAreas((await call('ledger')).areas);
      if(!areas.length){status.textContent='No visiting attorneys have signed yet.';return;}
      status.remove();
      const list=add(sheet,'ul');
      for(const area of areas)add(list,'li',area);
    }catch{if(box.isConnected)status.textContent='Signatures are unavailable. Try again later.';}
  }
  if(openLedger)return ledger();
  const welcome=view('Attorney registry','Licensed to practice? Verify your jurisdiction with the State Bar of Mars. Verification is optional. Keep personal details out of room chat.');
  button(welcome,'Visitor ledger',ledger);
  button(welcome,'Explore ethics sources · 56 U.S. jurisdictions',publicSources);
  if(online())button(welcome,'Signed visits',signedVisits);
  if(online())button(welcome,'Verify a license',application,'primary');
  if(!online())add(welcome,'p','Sign in to the online firm to submit a private application or check your status.');
  if(online())button(welcome,'My jurisdictions and reviews',overview);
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
  async function application(){
    const {enabled,admin,jurisdictions,licenses}=await call('overview');
    if(!enabled||admin)return overview();
    const box=view('Verify a license',privacy);
    const areas=jurisdictions.filter(j=>!licenses.some(r=>r.area===j&&['approved','pending'].includes(r.status)));
    if(areas.length){
      const name=input(box,'Full name as listed by the regulator',90);
      const label=add(box,'label','Licensing jurisdiction'),area=add(label,'select');
      add(area,'option','Choose a jurisdiction').value='';
      for(const j of areas)add(area,'option',j);
      const reference=input(box,'Public register link or registration number',300);
      add(box,'p','The reviewer checks your eligibility on the official register and verifies your identity through an independent contact. A submission alone grants no privileges.');
      const consent=check(box,'I consent to private review of this information.');
      button(box,'Submit for review',async()=>{
        await call('submit_license',{name:name.value.trim(),area:area.value,reference:reference.value.trim(),consent:consent.checked});
        await overview();
      },'primary');
    }
    button(box,'My jurisdictions and reviews',overview);
  }
  async function overview(){
    const data=await call('overview');
    const box=view('Your jurisdictions',privacy);
    if(!data.enabled)add(box,'p','Intake is closed until the firm configures a verification officer.');
    if(data.admin)button(box,'Developer review desk',admin,'primary');
    else if(data.enabled)button(box,'Verify a license',application,'primary');
    for(const r of data.licenses){
      const row=card(box,r.area+' · '+r.status,'Updated '+date(r.updated)+(r.expires?' · Expires '+date(r.expires):'')+(r.note?' · '+r.note:''));
      if(r.status==='approved')add(row,'p','Private approval ID · '+r.id);
      if(r.status==='approved')button(row,r.signed?'Remove my ledger entry':'Sign the visitor ledger',async()=>{
        if(r.signed){
          await call('sign_ledger',{id:r.id,signed:false});
          return overview();
        }
        const confirm=view('Sign for '+r.area+'?', 'The firm will see your jurisdiction under Signed visits. Someone who knows you may recognize your jurisdiction. Your name tag stays unchanged. You can remove your entry at any time.');
        button(confirm,'Share jurisdiction only',async()=>{
          await call('sign_ledger',{id:r.id,signed:true});
          await signedVisits();
        },'primary');
        button(confirm,'Cancel',overview);
      });
      if(r.status==='approved')button(row,r.visible?'Hide flair':'Show flair to the firm',async()=>{await call('display',{id:r.id,visible:!r.visible});await overview();});
      if(['pending','approved','clarify'].includes(r.status))button(row,'Withdraw '+r.area,async()=>{
        const confirm=view('Withdraw '+r.area+'?','This removes permission and any public label immediately.');
        button(confirm,'Confirm withdrawal',async()=>{await call('withdraw',{id:r.id});await overview();});
        button(confirm,'Keep',overview);
      });
    }
    if(data.licenses.some(r=>r.status==='approved'))button(box,'Audit local questions',queue,'primary');
    button(box,'Visitor ledger',ledger);
    button(box,'Refresh',overview);
  }
  function facts(box,item){
    const s=item.question;
    card(box,item.area+' · '+(item.graded?'Scored':'Ungraded')+' · Revision '+item.revision,s.subject+'\n'+s.body);
    for(const c of s.choices)card(box,c.grade,c.text+(c.why?'\n'+c.why:''));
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
    button(box,'Open a review from email',async()=>{
      const {jurisdictions}=await call('overview');
      const form=view('New private review','Use the matching account and jurisdiction from the applicant’s email.');
      const email=input(form,'Account email',254),name=input(form,'Name on register',90);
      const area=add(form,'select');area.setAttribute('aria-label','Jurisdiction');
      for(const j of jurisdictions)add(area,'option',j);
      const ref=input(form,'Official register reference',130);
      const consent=check(form,'The applicant requested verification and consented to private review.');
      button(form,'Open pending review',async()=>{
        await call('email_review',{email:email.value.trim(),area:area.value,name:name.value,reference:ref.value,consent:consent.checked});
        await admin();
      });
      button(form,'Cancel',admin);
    });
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

}
