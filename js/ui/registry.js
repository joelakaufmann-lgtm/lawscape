import { REGISTRY_EDITIONS } from '../data/registry-editions.js';
import { caseRules } from '../data/collections.js';
import { apiFetch } from '../online/client.js';

const privacy='Only the developer sees the name, official register reference and sign-in email. Please leave out documents and client data. Pending evidence expires in 30 days. A decision or withdrawal deletes the evidence from the active register. We keep account-linked status, dates and review history. These limits apply to the game register. Email stays in the developer’s mailbox. Approval lasts one year. The courtrooms display a flag for each represented jurisdiction without listing applicants. Your name tag stays private until you opt in.';
const date=ms=>new Date(ms).toLocaleDateString();

export async function registryDesk({page,card,add,button,link,online,onDispose}){
  let current=true,screen=0;
  function view(title,copy){
    const box=page('State Bar of Mars','A.D.A.  /  LICENSING DESK',title,copy);
    current=true;
    onDispose(()=>{current=false;screen++;box.replaceChildren();});
    return box;
  }
  const welcome=view('Attorney registry','Licensed to practice? Verify your jurisdiction with the State Bar of Mars. Verification is optional. Keep personal details out of room chat.');
  function instructions(){
    const email='Jkaufmann@bayith.net';
    const box=view('Verify your license by email','Email the developer at '+email+' with your jurisdiction and a link to your attorney listing on its official licensing website. The developer will verify your licensure and identity before marking that jurisdiction as verified.');
    const a=add(box,'a','Open email');a.href='mailto:'+email+'?subject=State%20Bar%20of%20Mars%20verification';
    button(box,'Copy address',async()=>{await navigator.clipboard.writeText(email);add(box,'p','Address copied.');});
    add(box,'p','Review your message before sending. The game’s deletion schedule does not cover the developer’s mailbox. Please omit documents, credentials and client information.');
    if(online())button(box,'My jurisdictions and reviews',overview);
  }
  if(online())button(welcome,'Verify a license',application,'primary');
  button(welcome,'Email verification instructions',instructions);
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
      const consent=check(box,'I consent to private review of this information and to the jurisdiction flag appearing in both courts upon approval.');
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
      if(r.status==='approved')button(row,r.visible?'Hide flair':'Show flair to the firm',async()=>{await call('display',{id:r.id,visible:!r.visible});await overview();});
      if(['pending','approved','clarify'].includes(r.status))button(row,'Withdraw '+r.area,async()=>{
        const confirm=view('Withdraw '+r.area+'?','This removes permission and any public label immediately.');
        button(confirm,'Confirm withdrawal',async()=>{await call('withdraw',{id:r.id});await overview();});
        button(confirm,'Keep',overview);
      });
    }
    if(data.licenses.some(r=>r.status==='approved'))button(box,'Audit local questions',queue,'primary');
    button(box,'Email instructions',instructions);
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
