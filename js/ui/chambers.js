import { JUSTICE_ERAS, JUSTICE_SCHEDULE } from '../data/justice-schedule.js';
import { JUSTICE_AVATARS } from '../data/mars-court.js';
import { PROJECT_REPO_URL } from '../data/feedback.js';
import { paintAvatar } from './bench.js';

const fields=['Judge name','Court','Subject area','Personality','Robot appearance','Sample exchange','What will players learn?'];

export function judgeBrief(values){
  return [
    'Check '+PROJECT_REPO_URL+' for an existing request for this judge. If one exists, return its link.',
    'Otherwise, show me a draft public issue titled “[Judge request] Build '+values[0]+' for '+values[1]+'”.',
    'Ask the developers to create the robot judge described below. Omit account details, chats, credentials and private case material.',
    'Wait for my approval before submitting one issue. Return the issue link.',
    '',...fields.map((label,i)=>label+' — '+values[i])
  ].join('\n');
}

export function judgeTerminal({page,button,add,card,link,close}){
  const values=fields.map(()=>'');
  const prompt=page('Judge’s Chambers','JUDICIAL ASSEMBLY  /  DESIGN TERMINAL','Would you like to create a judge?',
    'Propose an original robot for the developers to build. Keep the brief fictional and suitable for a public issue.');
  button(prompt,'Yes',edit,'primary');button(prompt,'No',close);
  function edit(){
    const form=page('Judge’s Chambers','01  /  DESIGN','Design a robot judge');
    const inputs=fields.map((label,i)=>{
      const input=add(add(form,'label',label),i>=5?'textarea':'input');
      input.value=values[i];input.maxLength=i<2?70:420;input.required=true;input.autocomplete='off';return input;
    });
    button(form,'Preview',()=>{
      for(const [i,input] of inputs.entries()){
        values[i]=input.value.trim();
        if(!values[i]){input.focus();throw new Error('Please complete all seven fields.');}
      }
      const view=page('Judge’s Chambers','02  /  PREVIEW','Review your proposal','Creating a request prepares instructions locally. Nothing has been sent.');
      fields.forEach((label,i)=>card(view,label,values[i]));
      button(view,'Edit',edit);button(view,'Create request',handoff,'primary');button(view,'Cancel',close);
    },'primary');
    button(form,'Cancel',close);
  }
  function handoff(){
    const view=page('Judge’s Chambers','03  /  HANDOFF','Request prepared','Give these instructions to your agent. Review the draft before authorizing a public issue.');
    const text=add(view,'textarea');text.rows=10;text.readOnly=true;text.value=judgeBrief(values);text.setAttribute('aria-label','Agent instructions');
    button(view,'Copy instructions for my agent',async()=>{
      try{await navigator.clipboard.writeText(text.value);add(view,'p','Copied.');}
      catch{text.select();add(view,'p','Select Copy to copy these instructions.');}
    },'primary');
    link(view,'LawScape issues ↗',PROJECT_REPO_URL+'/issues');
    button(view,'Edit',edit);button(view,'Close',close);
  }
}
export function productionSchedule({page,add}){
  const box=page('Production Schedule','Judge’s Chambers  /  Judicial Assembly','U.S. Supreme Court justices');
  const controls=add(box,'div',null,'schedule-controls');
  const search=add(controls,'input');
  search.type='search';search.placeholder='Search by justice, case or year';
  search.setAttribute('aria-label',search.placeholder);
  const era=add(controls,'select');
  era.setAttribute('aria-label','Court era');
  for(const text of ['All eras',...JUSTICE_ERAS])add(era,'option',text);
  const summary=add(box,'div',null,'schedule-summary');
  const count=add(summary,'p',null,'schedule-count');
  count.setAttribute('role','status');
  const label=add(summary,'label');
  const avatarsOnly=add(label,'input');
  avatarsOnly.type='checkbox';
  label.append(' Show avatars only');
  const list=add(box,'ol',null,'justice-schedule');
  list.setAttribute('aria-label','Production order');
  list.tabIndex=0;
  const normalize=s=>s.toLowerCase().replace(/[’'.]/g,'');
  const rows=JUSTICE_SCHEDULE.map(({name,years,era,role,cases},i)=>{
    const row=add(list,'li');
    const number=String(i+1).padStart(3,'0');
    const badge=add(row,'span',number);
    const look=JUSTICE_AVATARS.get('scj-'+number);
    if(look){
      const canvas=add(badge,'canvas');
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label',name+' robot avatar');
      paintAvatar(canvas,look,false,4);
    }
    const who=add(row,'div');
    add(who,'strong',name);
    add(who,'div',years);
    if(role)add(who,'em',role);
    const works=add(row,'div');
    for(const title of cases)add(works,'div',title);
    return {row,era,look,index:normalize([name,years,role,...cases].join(' '))};
  });
  function filter(){
    const terms=normalize(search.value).trim().split(/\s+/);
    let visible=0;
    for(const item of rows){
      item.row.hidden=(avatarsOnly.checked&&!item.look)||(era.selectedIndex>0&&item.era!==era.selectedIndex-1)||!terms.every(t=>item.index.includes(t));
      if(!item.row.hidden)visible++;
    }
    list.scrollTop=0;
    count.textContent=visible?visible+' of '+rows.length+' in production order   ·   Service years and notable cases':
      'No matches. Try another search or change the filters.';
  }
  search.addEventListener('input',filter);
  era.addEventListener('change',filter);
  avatarsOnly.addEventListener('change',filter);
  filter();
}
