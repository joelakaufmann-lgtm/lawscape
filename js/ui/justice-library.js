import { COURT_LIBRARY } from '../data/justice-library.js';
import { JUSTICE_SCHEDULE, JUSTICE_ERAS } from '../data/justice-schedule.js';
import { JUSTICE_SOURCES, justiceCitation } from '../data/justice-sources.js';
import { CHIEF_JUSTICES } from '../data/court.js';

const normalize = s => s.toLowerCase().replace(/[’'.]/g,'');
const date = day => day ? new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}) : 'present';

export function findJustices(query, filter='all') {
  const words=normalize(query).trim().split(/\s+/);
  const entries=filter==='hall' ? CHIEF_JUSTICES.map(c=>c.justiceId) : Object.keys(COURT_LIBRARY);
  return entries.filter(id=>{
    const bio=COURT_LIBRARY[id], item=JUSTICE_SCHEDULE[Number(id.slice(4))-1];
    if (filter==='chief' && !bio.service.some(([office])=>office==='chief')) return false;
    if (filter==='sitting' && bio.service.at(-1)[2]) return false;
    if (filter.startsWith('era-') && item.era!==Number(filter.slice(4))) return false;
    const text=normalize([item.name,bio.name,bio.born,...bio.education,...bio.service.flat(),...item.cases,JUSTICE_SOURCES[id]?.caption].join(' '));
    return words.every(word=>text.includes(word));
  });
}

function append(parent,tag,text) {
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
}
function link(parent,title,url) {
  const a=append(parent,'a',title+' ↗');
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
}

export function openJusticeLibrary(body, visit=null, initial=null) {
  body.innerHTML=`<section class="justice-library">
    <header><input aria-label="Search the justices" type="search" placeholder="Name, case, school or president">
      <select aria-label="Filter justices"><option value="all">All Justices</option><option value="chief">Chief Justices</option><option value="sitting">Sitting bench</option></select>
      <span role="status"></span></header>
    <div class="jl-pages"><nav aria-label="Justice index"></nav><article tabindex="0" aria-label="Justice profile"></article></div>
  </section>`;
  const $=selector=>body.querySelector(selector);
  const input=$('input'), filter=$('select'), list=$('nav'), page=$('article');
  filter.hidden=!!visit;
  JUSTICE_ERAS.forEach((era,i)=>append(filter,'option',era).value='era-'+i);
  let current=initial;
  function read(id){
    current=id;
    const bio=COURT_LIBRARY[id], item=JUSTICE_SCHEDULE[Number(id.slice(4))-1];
    const guide=JUSTICE_SOURCES[id], chief=CHIEF_JUSTICES.find(c=>c.justiceId===id);
    for (const b of list.children) b.setAttribute('aria-pressed',String(b.dataset.justice===id));
    page.replaceChildren();
    append(page,'small',visit?'GREAT HALL   /   MARBLE BUSTS':'U.S. SUPREME COURT   /   BIOGRAPHIES');
    append(page,'h2',bio.name);
    if (visit) {
      const talk=append(page,'button','Talk to '+chief.name);
      talk.className='jl-talk';
      talk.onclick=()=>visit(id);
    }
    if (chief) append(page,'p',chief.note);
    append(page,'h3','Service on the Court');
    for (const [office,start,end,president] of bio.service) {
      append(page,'strong',(office==='chief'?'Chief':'Associate')+' Justice');
      append(page,'p',date(start)+' – '+date(end)+' · Appointed by '+president);
    }
    append(page,'h3','Background');
    append(page,'p','Born in '+bio.born);
    const schools=append(page,'ul','');
    for (const line of bio.education) append(schools,'li',line);
    if (guide) {
      append(page,'h3',guide.historical?'From the Great Hall':'Reading from the robot bench');
      if(guide.historical) append(page,'p',guide.prompt);
      const source=justiceCitation(id,Object.keys(guide.passages)[0]);
      link(page,guide.caption+' · '+source.credit+' · '+source.pin,source.url);
      append(page,'p',guide.facts);
    }
    append(page,'h3','Cases to explore');
    const cases=append(page,'ul','');
    for (const title of item.cases) append(cases,'li',title);
    append(page,'p','Check each report for participation and authorship. Historical decisions may have changed.');
    const links=append(page,'footer','');
    link(links,'Full biography · Federal Judicial Center','https://www.fjc.gov/node/'+bio.nid);
    link(links,'Court register','https://www.supremecourt.gov/about/members_text.aspx');
    append(links,'small','History of the Federal Judiciary · Ask Supreme Court · December 2026');
    page.scrollTop=0;
  }
  function browse(){
    const results=findJustices(input.value,visit?'hall':filter.value);
    $('header span').textContent=results.length+(visit?' bust':' result')+(results.length===1?'':'s');
    list.replaceChildren();
    if(!results.length){
      page.replaceChildren();
      append(page,'p','No matches. Try a surname or a different filter.');
      return;
    }
    for (const id of results){
      const b=append(list,'button',COURT_LIBRARY[id].name);
      b.dataset.justice=id;
      append(b,'small',JUSTICE_SCHEDULE[Number(id.slice(4))-1].years);
      b.onclick=()=>read(id);
    }
    read(results.includes(current)?current:results[0]);
    const selected=list.querySelector('[aria-pressed=true]');
    list.scrollTop=selected.offsetTop-list.offsetTop;
    list.scrollLeft=selected.offsetLeft-list.offsetLeft;
  }
  input.oninput=filter.onchange=browse;
  browse();body.scrollTop=0;
}
