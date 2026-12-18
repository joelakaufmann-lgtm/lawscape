import { STUDY_CASES } from '../data/study-cases.js';
import { caseRules, STUDY_SHELVES, shelfForPack, searchShelf } from '../data/collections.js';
import { PRACTICE_PACKS, packSummary } from '../data/practice-packs.js';
import { CALIFORNIA_SCENARIOS, NEW_YORK_SCENARIOS } from '../data/state-questions.js';
import { GLOBAL_CURRICULUM } from '../data/jurisdictions.js';
import { ETHICS_ATLAS } from '../data/ethics-atlas.js';
import { SOURCE_CHECKS } from '../data/source-checks.js';

const escapeHTML = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link = (url, label) => `<a target="_blank" rel="noopener noreferrer" href="${escapeHTML(url)}">${escapeHTML(label)} ↗</a>`;
const skill = 'https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator';
const home = 'https://www.legalquants.com/', github = 'https://github.com/LegalQuants';

const data = {
  atlas: ETHICS_ATLAS, shelves: STUDY_SHELVES, regions: GLOBAL_CURRICULUM.regions,
  cases: [CALIFORNIA_SCENARIOS.find(q=>q.id==='ca_17_san_luis_obispo_wrong_attachment'),
          NEW_YORK_SCENARIOS.find(q=>q.id==='ny_email_24_the_misdirected_albany_email')]
};

// Public reading-room practice is isolated from the graded inbox and saved progress.
export function openCampus(action, openPanel, pack = 'mixed', {remember, notes, checkCode, returnToMail} = {}) {
  const body = openPanel('');
  document.getElementById('panel-inner').classList.add('campus-panel');
  const root = document.createElement('div');
  root.className = 'study-ui';
  body.append(root);
  const $ = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  function page(mode, context, title, html) {
    const heading = document.getElementById('panel-title');
    heading.textContent = title;
    heading.tabIndex = -1;
    root.dataset.mode = mode;
    root.innerHTML = '<div class="station-hero">' + context + '</div>' + (mode==='ask'?'':tabs(mode)) + html;
    body.scrollTop = 0;
    heading.focus({preventScroll:true});
  }
  function tabs(active) {
    return '<div class="switch">' + Object.entries({shelves:'Rules',study:'State packs',practice:'Case study',atlas:'U.S. sources',world:'World',checks:'Source checks',...(notes ? {notes:'My Notes'} : {})}).map(
      ([id,name])=>`<button data-panel="${id}" ${active===id?'aria-current="page"':''}>${name}</button>`).join('') + '</div>';
  }
  function ask() {
    const faq = [
      ['What is LegalQuants?', 'LegalQuants brings together lawyers who build and test their own AI systems. The community site introduces members, training and public projects.', /what (is|are) (a )?(legal ?quants?|lq)|community|who|about|people|members|legal ?quants?$/],
      ['How can I join?', 'The LegalQuants website explains LQ Assess and the Residency. Start there for current admissions information and training options.', /join|apply|admission|assess|residency|member|train|enroll|learn/],
      ['What can I build?', 'Start with lq-ai for open-source legal AI or lq-skills for examples of lawyer-built workflows. Open the project on GitHub and check its contribution guide before proposing a change.', /github|build|tools|project|repo|skill|contribute|open source|code|plugin/],
      ['What is LQ-AI?', 'The lq-ai project is an open-source AI system for legal teams that can run on your own infrastructure. This desk is a scripted guide to LegalQuants. It does not connect to a model.', /lq[ -]?ai|model|self.host/],
      ['How do I use the globe?', 'Choose Live globe in headquarters, click inside it and press D. Try “find lq in London” in the Discovery Terminal. The globe needs an internet connection.', /globe|city|cities|map|terminal|meetup|find lq/]
    ];
    page('ask','LQ HQ  /  Local guide','Ask LQ-AI',`
      <p class="note">Scripted answers about LegalQuants. Questions stay on this page. Leave out client details.</p>
      <div class="questions">${faq.map(([q],i)=>`<button data-faq="${i}">${q}</button>`).join('')}</div>
      <form id="askForm" class="row"><input required maxlength="240" aria-label="Ask about LegalQuants" placeholder="Ask about LegalQuants…"><button class="primary">Ask</button></form>
      <div id="answer" aria-live="polite"></div>
      <div class="links">${link(home,'LegalQuants.com')} ${link(github,'GitHub · LegalQuants')}</div>`);
    function answer(i) {
      const message = faq[i]?.[1] || 'I can help with membership, projects, LQ-AI and the globe. For other questions, try the community site or the GitHub organization below.';
      const more = i === 2 || i === 3 ? link(github+'/lq-ai','lq-ai') + ' ' + link(github+'/lq-skills','lq-skills') :
        i === 4 ? link('https://joelakaufmann-lgtm.github.io/LQ-globe-game/?arcade=1','Open globe') : '';
      $('#answer').innerHTML = `<p>${message}</p><div class="links">${more}</div>`;
      all('[data-faq]').forEach(b=>b.setAttribute('aria-pressed', Number(b.dataset.faq)===i));
    }
    all('[data-faq]').forEach(b=>b.onclick=()=>{ $('#askForm input').value=b.textContent; answer(Number(b.dataset.faq)); });
    $('#askForm').onsubmit = e => {
      e.preventDefault();
      const q = $('#askForm input').value.toLowerCase().replace(/[?!.]+$/,'').trim();
      answer([4,1,3,2,0].find(i=>faq[i][2].test(q)) ?? (/legal ?quants?/.test(q) ? 0 : -1));
    };
    answer(0);
  }

  const names = {nevada:'Nevada', arizona:'Arizona',california:'California',newyork:'New York',
    canada:'Canada · FLSC Model Code', englandwales:'England & Wales · SRA'};
  const sourcePath = p => skill + '/blob/' + data.atlas.sha + '/example-skills/' + p.path;
  const states = PRACTICE_PACKS.filter(p => p.state);
  const catalogue = skill + '/blob/' + data.atlas.sha + '/';
  const fold = word => word.normalize('NFD').replace(/[\u0300-\u036fʻ’']/g, '').toLowerCase().trim();
  const complete = data.atlas.places.filter(p => p.status === 'Complete').length;
  const publisher = {
    california:'https://www.calbar.ca.gov/legal-professionals/rules/rules-professional-conduct/current-rules-professional-conduct',
    newyork:'https://www.nycourts.gov/ad3/agc/rules.shtml'
  };
  const wiki='https://joelakaufmann-lgtm.github.io/ethics-check-skill-creator/#/';
  const wikiLink=code=>link(wiki+'jurisdictions/'+code+'.md','Ethics wiki');
  const checkLink=code=>SOURCE_CHECKS.some(q=>q.code===code)?`<button data-check="${code}">Source check →</button>`:'';
  const reference=(code,file)=>catalogue+'example-skills/ethics-check-'+code+'/references/'+file+'.md';
  const exercises=new Map(SOURCE_CHECKS.map(q=>[q.code,q]));
  const places=new Map([...data.atlas.places,...data.atlas.guides].map(p=>[p.code,p]));
  const ordered=[...SOURCE_CHECKS].sort((a,b)=>places.get(a.code).name.localeCompare(places.get(b.code).name,'en'));
  const topics=[...new Set(SOURCE_CHECKS.map(q=>q.topic))].sort();
  const sourceNotes=code=>catalogue+'example-skills/ethics-check-'+code+'/BUILD-NOTES.md';
  const reviewNotice='<strong class="source-review">Pending independent legal review</strong>';
  const checksDone=new Map();
  let topic='', search='', status='';
  const attempted=code=>checksDone.has(code);
  const missed=q=>attempted(q.code)&&checksDone.get(q.code)!==q.correct;
  function checks(code){
    if(code && exercises.get(code)?.topic!==topic)topic='';
    const round=topic?ordered.filter(item=>item.topic===topic):ordered;
    const q=exercises.get(code) || round.find(item=>!attempted(item.code)) || round.find(missed) || round[0];
    const index=round.indexOf(q);
    const local=data.atlas.places.find(p=>p.code===q.code);
    const place=places.get(q.code);
    page('checks','Law Library  /  Research desk','Source checks',`
      <p class="note">Linda needs a source for the file. Choose a jurisdiction or practice one research skill. Ungraded · Results last while this panel is open.</p>
      <div class="row"><select id="check-topic" aria-label="Choose a research skill"><option value="">All skills</option>${topics.map(t=>
        `<option ${topic===t?'selected':''}>${t}</option>`).join('')}</select>
        <select id="check-picker" aria-label="Choose a source check">${round.map(item=>
        `<option value="${item.code}" ${q===item?'selected':''}>${missed(item)?'↻ ':attempted(item.code)?'✓ ':''}${escapeHTML(places.get(item.code).name)}</option>`).join('')}</select></div>
      <p class="micro" id="check-count" role="status"></p>
      ${reviewNotice}
      <h3>${escapeHTML(place.name)} · ${escapeHTML(q.title)}</h3>
      <p>${escapeHTML(q.question)}</p>
      <div class="choices">${q.options.map((text,i)=>`<button data-source-answer="${i}"><b>${'ABC'[i]}</b><span>${escapeHTML(text)}</span></button>`).join('')}</div>
      <div id="feedback" aria-live="polite"></div>
      <div class="links">${q.reference?link(reference(q.code,q.reference),'Case source'):''}${link(sourceNotes(q.code),'Snapshot notes')}${wikiLink(q.code)}${local?link(local.publisher,'Publisher'):link(catalogue+'references/international/'+q.code+'.md','Research guide')}</div>
      <p class="note">This exercise uses the source inventory dated ${data.atlas.snapshot}. Check the governing text, applicable date and later changes before relying on any source.</p>
      ${returnToMail?'<button class="textlink" id="return-to-mail">Return to BarMail →</button>':''}`);
    if(returnToMail)$('#return-to-mail').onclick=returnToMail;
    $('#check-topic').onchange=e=>{topic=e.target.value;checks();};
    $('#check-picker').onchange=e=>checks(e.target.value);
    function progress(){
      const tried=round.filter(item=>attempted(item.code)).length;
      const score=tried-round.filter(missed).length;
      $('#check-count').textContent=(topic||'All skills')+' · '+tried+' of '+round.length+' tried · '+score+' correct · '+(tried-score)+' to review';
    }
    function reveal(choice,scroll){
      checksDone.set(q.code,choice);
      progress();
      const option=$('#check-picker').selectedOptions[0];
      option.text=(missed(q)?'↻ ':'✓ ')+option.text.replace(/^[↻✓] /,'');
      all('[data-source-answer]').forEach((b,i)=>{
        b.disabled=true;
        if(i===q.correct)b.className='correct';
        else if(i===choice)b.className='miss';
      });
      const remaining=round.slice(index+1).concat(round.slice(0,index));
      const next=remaining.find(item=>!attempted(item.code));
      const review=remaining.find(missed);
      $('#feedback').innerHTML=`<h3>${choice===q.correct?'Good call':'Check the highlighted answer'}</h3>
        <p>${escapeHTML(q.explanation)}</p>${reviewNotice}<div class="links"><button id="retry-check">Try again</button>
        ${next?`<button data-check="${next.code}">Next source →</button>`:(review?`<button data-check="${review.code}">Review a miss →</button>`:'')+'<button id="reset-checks">Restart round</button>'}</div>`;
      $('#retry-check').onclick=()=>{checksDone.delete(q.code);checks(q.code);};
      if(!next)$('#reset-checks').onclick=()=>{round.forEach(item=>checksDone.delete(item.code));checks();};
      if(scroll)$('#feedback').scrollIntoView({block:'nearest'});
    }
    progress();
    all('[data-source-answer]').forEach((b,i)=>b.onclick=()=>reveal(i,true));
    if(checksDone.has(q.code))reveal(checksDone.get(q.code),false);
  }
  function atlas() {
    page('atlas','Law Library  /  Catalogue','U.S. sources',`
      ${reviewNotice}
      <p>Try a source check in any of the 50 states, D.C. and five territories. Linda also offers BarMail case packs in all ${states.length} jurisdictions.</p>
      <p class="note">The ${link(catalogue+'example-skills/README.md','Ethics Check snapshot')} (${data.atlas.snapshot}) covers all four categories in ${complete} jurisdictions. Some files contain only historical or role-specific advice. Check current text with the publisher. See ${link(catalogue+'example-skills/DOWNLOADS-NEEDED.md','remaining gaps')}.</p>
      <div class="row"><input type="search" id="state" aria-label="Find a jurisdiction" placeholder="Place, code, topic or publication">
        <select aria-label="Filter U.S. sources" id="status"><option value="">All jurisdictions</option><option value="packs">BarMail packs</option><option value="local">Local shelves</option><option value="unconfirmed">Unconfirmed material</option><option value="reviews">Research leads</option><option value="untried">Untried checks</option><option value="missed">Checks to review</option>${topics.map(t=>`<option>${t}</option>`).join('')}</select></div>
      <p id="stateCount" class="micro" aria-live="polite"></p><div id="places"></div>`);
    $('#state').value=search;
    $('#status').value=status;
    function filter() {
      search=$('#state').value;
      const q=fold(search);
      status=$('#status').value;
      const exactCode=places.has(q) && q.length===2;
      const rows = data.atlas.places.filter(p => {
        const exercise=exercises.get(p.code);
        const terms=[p.name,exercise.title,exercise.topic,exercise.question,exercise.explanation,...p.leads.map(r=>r.label)];
        if(exactCode ? p.code!==q : !fold(terms.join(' ')).includes(q))return false;
        if (status === 'reviews') return p.leads.length;
        if (status === 'untried') return !attempted(p.code);
        if (status === 'missed') return missed(exercise);
        if (status === 'packs') return states.some(s => s.id === p.code);
        if (status === 'local') return data.shelves.some(s => s.code === p.code);
        if (status === 'unconfirmed') return p.unconfirmed;
        return !status || status === exercise.topic;
      });
      $('#stateCount').textContent = rows.length + ' of ' + data.atlas.places.length + ' U.S. jurisdictions';
      $('#places').innerHTML = rows.map(p=>{
        const shelf = data.shelves.find(s=>s.code===p.code);
        const assignment = states.find(s => s.id === p.code);
        const summary = assignment ? packSummary(assignment) + ' · Pending independent legal review' : 'No BarMail pack';
        const exercise=exercises.get(p.code);
        const progress=missed(exercise)?' · Review':attempted(p.code)?' · Correct':'';
        return `<div class="source-entry"><div class="place"><div><strong>${escapeHTML(p.name)} · ${p.code.toUpperCase()}</strong>
          <span>${exercise.topic} · ${escapeHTML(exercise.title)}${progress}<br>${summary} · ${shelf?'Local shelf':'External references'}
          ${p.unconfirmed ? ' · Includes unconfirmed material' : ''}${p.code === 'mp' ? ' · Incorporated ABA text and signed Rule 5(d) order missing' : ''}</span></div>
          <div class="links">${checkLink(p.code)}${shelf?`<button data-shelf="${shelf.id}">Local shelf →</button>`:''}${assignment ? `<button data-study="${p.code}">Try a case →</button>` : ''}${link(p.publisher, 'Publisher')}</div></div>
          <details><summary>Sources and limits${p.leads.length?' · '+p.leads.length+' research lead'+(p.leads.length===1?'':'s'):''}</summary>
          <p class="note">${escapeHTML(exercise.explanation)}${shelf?' Local shelf · '+escapeHTML(shelf.snapshot):''}</p>
          <div class="links">${link(sourcePath(p),p.code==='dc'?'Conduct pointers':'Conduct record')}
          ${link(reference(p.code,p.code==='nv'?'scr':'admission-discipline'),'Admission and discipline')}
          ${link(reference(p.code,'disciplinary-procedure'),'Procedure')}
          ${link(reference(p.code,'opinions-index'),'Opinion index')}
          ${link(reference(p.code,'opinions-full'),'Opinion record')}
          ${link(sourceNotes(p.code),'Snapshot notes')}${wikiLink(p.code)}</div>
          ${p.leads.map(r=>`<div>${link(r.url,escapeHTML(r.label))}</div>`).join('')}</details></div>`;
      }).join('') || '<p>No matches. Try another state or clear the status filter.</p>';
    }
    $('#state').oninput = $('#status').onchange = filter;
    filter();
  }

  function world() {
    page('world','Law Library  /  Pearl reading room','World collections',`
      <h3>England &amp; Wales</h3>
      <p>28 SQE-style questions and a shelf of SRA Principles and Codes. Review each exercise against the relevant code. Scope Scotland and Northern Ireland separately.</p>
      <button class="textlink" data-shelf="englandwales">Read the SRA shelf →</button>
      <h3>Canada</h3>
      <p>25 questions across Ontario, British Columbia and Saskatchewan plus five ungraded emails. Practitioner review is pending. Collect provincial sources before expanding. The national model code is a separate reference.</p>
      <button class="textlink" data-shelf="canada">Read the FLSC Model Code →</button>
      <h3>Research guides</h3>
      <p class="note">Find a legal system and professional role. These guides link to publishers and access notes. Verify the governing text and date before use. Hong Kong sources are live only.</p>
      <div class="links">${link(catalogue+'example-skills/INTERNATIONAL-PRINCIPLES.md',data.atlas.guides.reduce((total,g)=>total+g.lessons,0)+' disciplinary lessons')}</div>
      <div class="row"><input type="search" id="guide-query" aria-label="Find a legal system or profession" placeholder="Try Singapore, Québec or barristers">
        <select id="guide-kind" aria-label="Filter by guide contents"><option value="">All guides</option><option value="lessons">With decision lessons</option><option value="roles">Multiple professions</option></select></div>
      <p class="micro" id="guide-count" aria-live="polite"></p><div id="guides"></div>
      <h3>Further destinations</h3><p class="note">The July 2026 community list guides outreach. A location can involve more than one legal system.</p>
      ${data.regions.map(region=>`<p><strong>${escapeHTML(region.name)}</strong><br>${escapeHTML(region.places.join(' · '))}</p>`).join('')}`);
    function filterGuides() {
      const terms = fold($('#guide-query').value).split(/\s+/);
      const guides = data.atlas.guides.filter(g => {
        if ($('#guide-kind').value==='lessons'&&!g.lessons)return false;
        if ($('#guide-kind').value==='roles'&&g.roles.length<2)return false;
        const description = fold([g.code, g.name, ...g.roles].join(' '));
        return terms.every(t => description.includes(t));
      });
      $('#guide-count').textContent = guides.length + ' of ' + data.atlas.guides.length + ' guides · Source review December 12, 2026';
      $('#guides').innerHTML = guides.map(g => {
        const local = g.code === 'gbr-ew' ? ['englandwales','SRA shelf · 28 SQE-style cases']
          : ['can-on','can-bc','can-sk'].includes(g.code) ? ['canada-practice','Canada practice · 25 cases across three provinces'] : null;
        return `<div class="place"><div><strong>${escapeHTML(g.name)}</strong><span>${escapeHTML(g.roles.join(' · '))}<br>
          ${local ? `<button class="textlink" data-shelf="${local[0]}">${local[1]} →</button>` : 'Guide only'}${g.lessons?' · '+g.lessons+' decision lessons':''}${g.code==='hkg'?' · Live access only':''}</span></div>
          <div class="links">${link(catalogue + 'references/international/' + g.code + '.md','Guide')}
          ${link(sourceNotes(g.code),'Publications')}${wikiLink(g.code)}${checkLink(g.code)}</div></div>`;
      }).join('') || '<p>No guides matched. Try a shorter name or a profession.</p>';
    }
    $('#guide-query').oninput = $('#guide-kind').onchange = filterGuides;
    filterGuides();
  }

  function shelves(id=shelfForPack(pack),query='') {
    page('shelves','Law Library  /  Oak stacks','Rule Library',`
      <div class="row search"><select id="shelf" aria-label="Select collection">${data.shelves.map(s=>`<option value="${s.id}">${escapeHTML(names[s.id] || s.tabLabel || s.title)}</option>`).join('')}</select>
        <input type="search" id="query" placeholder="Rule number or words" aria-label="Search rules"></div>
      <div id="origin"></div>
      <p class="micro" id="total" aria-live="polite"></p>
      <div id="results"></div>`);
    $('#shelf').value = id;
    $('#query').value = query;
    function render() {
      const s = data.shelves.find(entry=>entry.id===$('#shelf').value);
      const us = data.atlas.places.find(p=>p.code===s.code);
      $('#origin').innerHTML = `<p class="note">LawScape snapshot · ${escapeHTML(s.snapshot)}. ${escapeHTML(s.note)}
        ${s.id==='california'?'The original extract has spacing and page-break errors. Check the publisher’s text.':''}</p>
        <div class="links">${link(publisher[s.id] || s.officialUrl,s.study ? 'Study sources' : 'Publisher')}
        ${(s.resources || []).map(r => link(r.href, escapeHTML(r.title))).join(' ')}
        ${us?link(sourcePath(us),'Ethics Check · '+us.status.toLowerCase()+' by category')+checkLink(us.code):''}
        <button data-panel="atlas">All U.S. sources →</button></div>`;
      const matches = searchShelf(s, $('#query').value);
      $('#total').textContent = matches.length+' of '+s.rules.length+' entries · '+matches.filter(r=>r.text).length+' with text';
      $('#results').innerHTML = matches.map(r=>{
        const item = STUDY_CASES.find(q => q.shelfId === s.id && q.ruleNumbers.includes(r.number));
        const reserved = /reserved|abrogated|^\[blank\]$/i.test(r.title);
        const sample = r.number==='4.4' && ['california','newyork'].includes(s.id);
        return `<details ${matches.length===1?'open':''}><summary>${escapeHTML(r.number)} &nbsp; ${escapeHTML(r.title)} ${r.text || reserved ? '' : ' · No local text'}</summary>
          <div class="links">${link(sample ? caseUrl(s.id) : publisher[s.id] || r.url,s.id === 'mpre' ? 'NCBE study source' : 'Publisher source')} ${item ? `<button data-study="${item.id}">Try a case →</button>` : ''}${sample?`<button data-case="${s.id==='california'?0:1}">Try this case →</button>`:''}</div>
          <div class="rule">${escapeHTML(r.text || (reserved ? 'This number has no operative text in this edition.' : 'This entry has no bundled text. Check the publisher for its status.'))}</div></details>`;
      }).join('') || '<p>No entries matched. Try a shorter term or a different collection.</p>';
    }
    $('#shelf').onchange = () => { $('#query').value=''; render(); };
    $('#query').oninput = render;
    render();
  }

  const attempts = new Map();
  const parallels = STUDY_CASES.filter(q => q.id.endsWith('_attachment'));
  const compareButtons = current => parallels.map(q => `<button data-study="${q.id}" aria-pressed="${q === current}">${q.jurisdiction}${attempts.has(q.id) ? ' ✓' : ''}</button>`).join('');
  const studyRule = ({shelf, rule}) => `<details><summary>${escapeHTML(shelf.citation + ' ' + rule.number + ' · ' + rule.title)}</summary>
    <p class="note">${escapeHTML(shelf.snapshot)} · ${link(rule.url, shelf.publisher)}</p>
    <div class="rule">${escapeHTML(rule.text)}</div></details>`;

  function study(id) {
    const chosen = states.find(p => p.id === (id || pack));
    const q = STUDY_CASES.find(item => item.id === id)
      || STUDY_CASES.find(item => item.sourceType === chosen?.sourceType) || STUDY_CASES[0];
    const cases = STUDY_CASES.filter(item => item.sourceType === q.sourceType);
    const attachment = cases.find(item => parallels.includes(item));
    const index = cases.indexOf(q);
    const next = cases.slice(index + 1).concat(cases.slice(0, index)).find(item => !attempts.has(item.id));
    const comparing = parallels.includes(q);
    const nextOffice = comparing && parallels.find(item => item !== q && !attempts.has(item.id));
    const choices = [...q.choices];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    page('study','Law Library  /  Practice desk', q.jurisdiction + ' · ' + q.subject, `
      <div class="row">
        <select id="study-pack" aria-label="Practice jurisdiction">${states.map(p =>
          `<option value="${p.id}" ${p.sourceType === q.sourceType ? 'selected' : ''}>${p.label} · ${p.studyCount} cases</option>`).join('')}</select>
        <select id="study-case" aria-label="Choose a case">${cases.map((item,i) =>
          `<option value="${item.id}" ${item === q ? 'selected' : ''}>${attempts.has(item.id) ? '✓ ' : ''}${i + 1}. ${escapeHTML(item.subject)}</option>`).join('')}</select>
      </div>
      <p class="note">Ungraded · Pending independent legal review. Notes last for this session. Your assignment, gold and Ethics stay the same.</p>
      ${comparing ? `<strong>Friday’s attachment · Try the same delivery in another state</strong><div class="questions">${compareButtons(q)}</div>` : ''}
      <p class="micro">${q.office ? 'BarMail' : index < 5 ? 'Opening five' : 'Further practice'} · ${['','Foundation','Practice','Advanced'][q.difficulty]} · ${escapeHTML(q.from + ' / ' + q.role)}</p>
      <p>${escapeHTML(q.body)}</p>
      <div class="choices">${choices.map((choice,j) => `<button data-answer="${j}"><b>${'ABC'[j]}</b><span>${escapeHTML(choice.text)}</span></button>`).join('')}</div>
      <div id="feedback" aria-live="polite"></div>
      <div id="case-rules">${caseRules(q).map(studyRule).join('')}</div>
      <div class="links"><button data-study="${cases[(index + 1) % cases.length].id}">Next case →</button>
        ${!comparing && attachment ? `<button data-study="${attachment.id}">Compare Friday’s attachment →</button>` : ''}
        ${q.shelfId ? `<button data-shelf="${q.shelfId}">Browse ${q.jurisdiction} rules →</button>` : link(q.sourceUrl, 'Publisher') + link(q.authorityUrl, 'Source record') + checkLink(q.office)}</div>`);

    $('#study-pack').onchange = () => study($('#study-pack').value);
    $('#study-case').onchange = () => study($('#study-case').value);
    function reveal(selected, scroll) {
      attempts.set(q.id, selected);
      if (scroll) remember?.(q, q.choices.indexOf(selected));
      all('[data-answer]').forEach((b, j) => {
        b.disabled = true;
        if (choices[j].grade === 'correct') b.className = 'correct';
        else if (selected === choices[j]) b.className = 'miss';
      });
      const option = $('#study-case').selectedOptions[0];
      if (!option.text.startsWith('✓')) option.text = '✓ ' + option.text;
      if (comparing) $('.questions').innerHTML = compareButtons(q);
      const others = comparing ? parallels.filter(item => item !== q && attempts.has(item.id)) : [];
      $('#feedback').innerHTML = `<h3>${selected.grade === 'correct' ? 'That matches the key.' : 'Compare your reply'}</h3>
        ${selected.grade !== 'correct' ? `<p>${escapeHTML(selected.why || selected.text)}</p><p><strong>Preferred reply</strong> · ${escapeHTML(q.choices.find(c => c.grade === 'correct').text)}</p>` : ''}
        <p>${escapeHTML(q.explanation)}</p><strong>${escapeHTML(q.rule)}</strong>${q.office ? `<p>${escapeHTML(q.sourceNote)}</p>` : ''}
        ${q.id === 'id_unsigned' ? '<details><summary>What if the drafting fee was unpaid?</summary><p>Without payment, the unsigned document may fall within the exception. Separately, 1.16A(f) limits withholding file materials for nonpayment when it would cause imminent prejudice to the client.</p></details>' : ''}
        ${others.length ? `<h3>Compare your other offices</h3>${others.map(item => `<p><strong>${item.jurisdiction}</strong> · ${escapeHTML(item.explanation)}</p>${caseRules(item).map(studyRule).join('')}`).join('')}` : ''}
        <div class="links"><button id="retry-study">Try again</button>
          ${nextOffice ? `<button id="next-office">Compare with ${nextOffice.jurisdiction} →</button>` : ''}
          ${next ? `<button data-study="${next.id}">Next unanswered case →</button>` : 'You’ve tried every case in this pack.'}</div>`;
      if (nextOffice) $('#next-office').onclick = () => study(nextOffice.id);
      $('#retry-study').onclick = () => { attempts.delete(q.id); study(q.id); };
      if (scroll) $('#feedback').scrollIntoView({block:'nearest'});
    }
    all('[data-answer]').forEach((b,j) => b.onclick = () => reveal(choices[j], true));
    if (attempts.has(q.id)) reveal(attempts.get(q.id), false);
  }

  const caseUrl = key => key==='california'
    ? 'https://www.calbar.ca.gov/sites/default/files/portals/0/documents/rules/Rules-of-Professional-Conduct.pdf#page=55'
    : 'https://www.nycourts.gov/ad3/agc/rules/07-01-2026-NYCRR-Part-1200.pdf#page=188';
  const answers = [];
  function practice(i=0) {
    const q = data.cases[i], id = i ? 'newyork':'california';
    page('practice','Study table  /  BarMail','One memo, two offices',`
      <div class="switch">${data.cases.map((c,j)=>`<button data-case="${j}" ${i===j?'aria-current="page"':''}>${c.jurisdiction} ${answers[j]!=null?'✓':''}</button>`).join('')}</div>
      <p class="note">Two fictional exercises from LawScape. Ungraded notes last for this session. No gold or Ethics changes.</p>
      <button class="textlink" data-study="id_attachment">Friday’s attachment · Compare four more states →</button>
      <h3>${escapeHTML(q.subject)}</h3><p class="micro">${escapeHTML(q.from)} · ${escapeHTML(q.role)}</p>
      <p>${escapeHTML(q.body)}</p>
      <div class="choices">${q.choices.map((c,j)=>`<button data-choice="${j}"><b>${'ABCD'[j]}</b><span>${escapeHTML(c.text)}</span></button>`).join('')}</div>
      <div id="feedback" aria-live="polite"></div>
      <div class="links"><button id="readRule">Read the local Rule 4.4 →</button>${link(caseUrl(id),'Publisher PDF')}</div>
      <p class="note">${escapeHTML(q.sourceNote)} Independent practitioner approval is unrecorded.</p>`);
    $('#readRule').onclick=()=>shelves(id,'4.4');
    function reveal(j,scroll) {
      answers[i]=j;
      if (scroll) remember?.(q, j);
      const correct = q.choices[j].grade==='correct';
      all('[data-choice]').forEach((b,n)=>{
        b.disabled = true;
        if(q.choices[n].grade==='correct') b.className='correct';
        else if(n===j) b.className='miss';
      });
      const done = answers[1-i]!=null;
      $('#feedback').innerHTML = `<h3>${correct?'That matches the key.':'Review the highlighted choice.'}</h3>
        <p>${escapeHTML(q.explanation)}</p><strong>${escapeHTML(q.rule)}</strong>${q.office ? `<p>${escapeHTML(q.sourceNote)}</p>` : ''}
        ${done?`<h3>What changed?</h3><p>The California example asks how much you can read once privilege and the error are apparent. The New York example asks what notice Rule 4.4(b) requires. Other law may impose additional duties. Compare both sources before drawing a broader conclusion.</p>
        <div class="links">${link(caseUrl('california'),'California 4.4')} ${link(caseUrl('newyork'),'New York 4.4(b)')}</div>`:''}
        <div class="links"><button data-case="${1-i}">${done?'Review':'Try'} ${data.cases[1-i].jurisdiction} →</button><button id="retry">Try again</button></div>`;
      $('#retry').onclick = () => { delete answers[i]; practice(i); };
      if(scroll) $('#feedback').scrollIntoView({block:'nearest'});
    }
    all('[data-choice]').forEach(b=>b.onclick=()=>reveal(Number(b.dataset.choice),true));
    if(answers[i]!=null) reveal(answers[i],false);
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('[data-panel],[data-case],[data-shelf],[data-study],[data-check]');
    if (!b) return;
    if (b.dataset.check) return checks(b.dataset.check);
    if (b.dataset.study) return study(b.dataset.study);
    if (b.dataset.shelf) return shelves(b.dataset.shelf);
    if (b.dataset.case) return practice(Number(b.dataset.case));
    ({shelves,practice,study,world,atlas,checks,notes})[b.dataset.panel]();
  });
  ({ask_lq:ask,rules:shelves,compare:practice,us_atlas:atlas,world_atlas:world,checks:()=>checks(checkCode),study})[action]();
}
