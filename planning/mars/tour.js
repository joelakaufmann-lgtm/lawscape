// This is a local design study. It does not touch accounts, saves or rewards.
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const scenes = all('main section'), panel = $('#panel'), content = $('#content');
const escapeHTML = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link = (url, label) => `<a target="_blank" rel="noopener noreferrer" href="${escapeHTML(url)}">${escapeHTML(label)} ↗</a>`;
const skill = 'https://github.com/joelakaufmann-lgtm/ethics-check-skill-creator';
const home = 'https://www.legalquants.com/', github = 'https://github.com/LegalQuants';
let data = window.previewData, position = 0;

async function fromSource() {
  const [atlas, rules, states, world] = await Promise.all([
    fetch('atlas.json').then(r => r.json()), import('../../js/data/rules.js'),
    import('../../js/data/state-questions.js'), import('../../js/data/jurisdictions.js')
  ]);
  return { atlas, shelves:rules.RULE_LIBRARY, regions:world.GLOBAL_CURRICULUM.regions,
    cases:[states.CALIFORNIA_SCENARIOS.find(q=>q.id==='ca_17_san_luis_obispo_wrong_attachment'),
           states.NEW_YORK_SCENARIOS.find(q=>q.id==='ny_email_24_the_misdirected_albany_email')] };
}

function go() {
  const index = scenes.findIndex(scene => '#' + scene.id === location.hash);
  position = Math.max(0,index);
  if (panel.open) panel.close();
  const current = scenes[position];
  $('.tour').dataset.scene = current.id;
  scenes.forEach(scene => scene.hidden = scene !== current);
  all('nav a').forEach((a,i) => i === position ? a.setAttribute('aria-current','step') : a.removeAttribute('aria-current'));
  document.title = 'LawScape • Astra | ' + $('nav a[aria-current]').textContent.trim().slice(2).trim();
  window.scrollTo(0,0);
}
function move(by) { location.hash = scenes[(position + by + scenes.length) % scenes.length].id; }
$('#prev').onclick = () => move(-1);
$('#next').onclick = () => move(1);
addEventListener('hashchange',go);
addEventListener('keydown', e => {
  if (e.key==='Escape' && panel.open && !e.isComposing) {
    e.preventDefault();
    panel.close();
    return;
  }
  if ($('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowRight') move(1);
  if (e.key === 'ArrowLeft') move(-1);
});
$('#art').onclick = () => {
  const img = scenes[position].querySelector('img');
  const box = $('#lightbox img');
  box.src = img.src;
  box.alt = img.alt;
  $('#lightbox').showModal();
};
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
});
function page(mode, context, title, html) {
  panel.dataset.mode = mode;
  $('#context').textContent = context;
  content.innerHTML = `<h2 id="panelTitle" tabindex="-1">${title}</h2>` + html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  $('#panelTitle').focus({preventScroll:true});
}
function tabs(active) {
  return '<div class="switch">' + Object.entries({roadmap:'Build order',atlas:'U.S. sources',world:'World'}).map(
    ([id,name])=>`<button data-panel="${id}" ${active===id?'aria-current="page"':''}>${name}</button>`).join('') + '</div>';
}
function roadmap() {
  page('roadmap','Astra proposal  /  11 Dec 2026','The Mars campus',tabs('roadmap') + `
    <p>Start with one playable route from launch to a decision at the library table. Give players a reason to come back with each new jurisdiction.</p>
    <ol class="plan">
      <li><h3>Leave Earth</h3><p>Bring the rocket to the home page and title screen. Return players straight to their saved attorney. Keep the solo and invited firm entrances distinct.</p></li>
      <li><h3>Land on Juris Avenue</h3><p>Replace the lunar backdrop with layered rust mesas. Triangulate the dome, set the sun low and fade the glass near street signs. Keep Holmes Lake and the current walking routes.</p></li>
      <li><h3>Open headquarters</h3><p>Replace the staffed desks and robot concierge with a green projection globe and an Ask LQ-AI console. Keep the live globe a separate, optional connection.</p><button data-panel="ask">Try Ask LQ-AI →</button></li>
      <li><h3>Open the Law Library</h3><p>Give everyone free access at the oak shelves. Use the desk for a California and New York case and the pearl reading room for international collections.</p><button data-panel="practice">Try the two-office case →</button></li>
      <li><h3>Reach 50 states</h3><p>Audit California and New York, pilot Nevada, then add Washington, Texas, Ohio, Minnesota, Nebraska, Idaho and Maine. Work through the remaining states with local reviewers. Track D.C. and five territories separately.</p><button data-panel="atlas">Browse all 56 source records →</button></li>
      <li><h3>Expand internationally</h3><p>Deepen the England &amp; Wales and Canadian packs. Recruit reviewers for Singapore, Hong Kong and Ireland. Every release needs a dated source, local review, tested feedback and a way to withdraw a stale question.</p><button data-panel="world">See international priorities →</button></li>
    </ol>
    <p class="note">Concept art and interactive study preview. The current release remains 0.13.1. The walkthrough has no save file or scoring.</p>`);
}
function ask() {
  const faq = [
    ['What is LegalQuants?', 'LegalQuants brings together lawyers who build and test their own AI systems. The community site introduces members, training and public projects.', /what (is|are) (a )?(legal ?quants?|lq)|community|who|about|people|members|legal ?quants?$/],
    ['How can I join?', 'The LegalQuants website explains LQ Assess and the Residency. Start there for current admissions information and training options.', /join|apply|admission|assess|residency|member|train|enroll|learn/],
    ['What can I build?', 'Start with lq-ai for open-source legal AI or lq-skills for examples of lawyer-built workflows. Open the project on GitHub and check its contribution guide before proposing a change.', /github|build|tools|project|repo|skill|contribute|open source|code|plugin/],
    ['What is LQ-AI?', 'The lq-ai project is an open-source AI system for legal teams that can run on your own infrastructure. This desk is a scripted guide to LegalQuants. It does not connect to a model.', /lq[ -]?ai|model|self.host/],
    ['How do I use the globe?', 'Open the globe, click inside it and press D. Try “find lq in London” in the Discovery Terminal. The globe needs an internet connection.', /globe|city|cities|map|terminal|meetup|find lq/]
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

const shelfCode = {nevada:'nv',arizona:'az',california:'ca',newyork:'ny',canada:'ca-model',englandwales:'ew'};
const names = {nevada:'Nevada', arizona:'Arizona',california:'California',newyork:'New York',
  canada:'Canada · FLSC Model Code', englandwales:'England & Wales · SRA'};
const sourcePath = p => skill + '/blob/' + data.atlas.sha + '/example-skills/' + p.path;
const packCounts = {ca:20,ny:33};
const publisher = {
  california:'https://www.calbar.ca.gov/legal-professionals/rules/rules-professional-conduct/current-rules-professional-conduct',
  newyork:'https://www.nycourts.gov/ad3/agc/rules.shtml'
};
function atlas() {
  page('atlas','Law Library  /  Catalogue','U.S. sources',tabs('atlas') + `
    <p>All 50 states, D.C. and five territories. California and New York have dedicated question packs in LawScape. Nevada is the proposed pilot for a new pack.</p>
    <p class="note">The ${link(skill,'Ethics Check Skill Creator')} lists 8 complete examples, 41 partial examples and 7 stubs as of December 10, 2026. These labels describe the files in each example. They do not establish currency or legal review.</p>
    <div class="row"><input type="search" id="state" aria-label="Find a jurisdiction" placeholder="State or abbreviation">
      <select aria-label="Filter by example status" id="status"><option value="">All examples</option><option>Complete</option><option>Partial</option><option>Stub</option></select></div>
    <p id="stateCount" class="micro" aria-live="polite"></p><div id="places"></div>`);
  function filter() {
    const q = $('#state').value.trim().toLowerCase();
    const rows = data.atlas.places.filter(p=>(!q || p.name.toLowerCase().includes(q) || p.code===q) && (!$('#status').value || $('#status').value===p.status));
    $('#stateCount').textContent = rows.length + ' of 56 U.S. jurisdictions';
    $('#places').innerHTML = rows.map(p=>{
      const shelf = Object.keys(shelfCode).find(key=>shelfCode[key]===p.code);
      const description = p.status==='Stub' ? 'Starting points' : p.code==='dc'? 'Source pointers only' :
        p.code==='az' ? 'Index and excerpts' : 'Reference file';
      return `<div class="place"><div><strong>${escapeHTML(p.name)}</strong><span>${p.status} example · ${packCounts[p.code] ? packCounts[p.code]+' questions' : 'Pack planned'}</span></div>
        <div class="links">${shelf?`<button data-shelf="${shelf}">Local shelf →</button>`:''}${link(sourcePath(p),description)}</div></div>`;
    }).join('') || '<p>No matches. Try another state or clear the status filter.</p>';
  }
  $('#state').oninput = $('#status').onchange = filter;
  filter();
}

function world() {
  page('world','Law Library  /  Pearl reading room','World collections',tabs('world')+`
    <h3>England &amp; Wales</h3>
    <p>28 SQE-style questions and a shelf of SRA Principles and Codes. Review each exercise against the relevant code. Scope Scotland and Northern Ireland separately.</p>
    <button class="textlink" data-shelf="englandwales">Read the SRA shelf →</button>
    <h3>Canada</h3>
    <p>25 questions across Ontario, British Columbia and Saskatchewan plus five ungraded emails. Practitioner review is pending. Collect provincial sources before expanding. The national model code is a separate reference.</p>
    <button class="textlink" data-shelf="canada">Read the FLSC Model Code →</button>
    <h3>Proposed next desks</h3><p>Singapore, Hong Kong and Ireland. Identify the regulator, lawyer’s role, source language, rights and local reviewer for each. Pilot one dilemma before building a full pack.</p>
    <h3>Further destinations</h3><p class="note">The July 2026 community list guides outreach. A location can involve more than one legal system.</p>
    ${data.regions.map(region=>`<p><strong>${escapeHTML(region.name)}</strong><br>${escapeHTML(region.places.join(' · '))}</p>`).join('')}`);
}

function shelves(id='nevada',query='') {
  page('shelves','Law Library  /  Oak stacks','Rules of conduct',`
    <div class="row search"><select id="shelf" aria-label="Select collection">${data.shelves.map(s=>`<option value="${s.id}">${names[s.id]}</option>`).join('')}</select>
      <input type="search" id="query" placeholder="Rule number or words" aria-label="Search rules"></div>
    <div id="origin"></div>
    <p class="micro" id="total" aria-live="polite"></p>
    <div id="results"></div>`);
  $('#shelf').value = id;
  $('#query').value = query;
  function render() {
    const s = data.shelves.find(entry=>entry.id===$('#shelf').value);
    const us = data.atlas.places.find(p=>p.code===shelfCode[s.id]);
    $('#origin').innerHTML = `<p class="note">LawScape snapshot · ${escapeHTML(s.snapshot)}. ${escapeHTML(s.note)}
      ${s.id==='california'?'The original extract has spacing and page-break errors. Check the publisher’s text.':''}</p>
      <div class="links">${link(publisher[s.id] || s.officialUrl,'Publisher')}
      ${us?link(sourcePath(us),'Ethics Check · '+us.status.toLowerCase()+' example'):''}
      <button data-panel="atlas">All U.S. sources →</button></div>`;
    const q = $('#query').value.trim().toLowerCase().replace(/^rule\s+/,'');
    const matches = s.rules.filter(r=>!q || (/^\d+(\.\d+)*[a-z]?$/i.test(q) ? r.number.toLowerCase().replace(/^\D+/,'').startsWith(q) :
      [s.citation+' '+r.number,r.title,r.text].join(' ').replace(/\s+/g,' ').toLowerCase().includes(q)));
    $('#total').textContent = matches.length+' of '+s.rules.length+' entries · '+matches.filter(r=>r.text).length+' with text';
    $('#results').innerHTML = matches.map(r=>{
      const sample = r.number==='4.4' && ['california','newyork'].includes(s.id);
      return `<details ${matches.length===1?'open':''}><summary>${escapeHTML(r.number)} &nbsp; ${escapeHTML(r.title)} ${r.text?'':' · No local text'}</summary>
        <div class="links">${link(sample ? caseUrl(s.id) : publisher[s.id] || r.url,'Publisher source')} ${sample?`<button data-case="${s.id==='california'?0:1}">Try this case →</button>`:''}</div>
        <div class="rule">${escapeHTML(r.text || 'This entry has no bundled text. Check the publisher for its status.')}</div></details>`;
    }).join('') || '<p>No entries matched. Try a shorter term or a different collection.</p>';
  }
  $('#shelf').onchange = () => { $('#query').value=''; render(); };
  $('#query').oninput = render;
  render();
}

const caseUrl = key => key==='california'
  ? 'https://www.calbar.ca.gov/sites/default/files/portals/0/documents/rules/Rules-of-Professional-Conduct.pdf#page=55'
  : 'https://www.nycourts.gov/ad3/agc/rules/07-01-2026-NYCRR-Part-1200.pdf#page=188';
const answers = [];
function practice(i=0) {
  const q = data.cases[i], id = i ? 'newyork':'california';
  page('practice','Study table  /  BarMail','One memo, two offices',`
    <div class="switch">${data.cases.map((c,j)=>`<button data-case="${j}" ${i===j?'aria-current="page"':''}>${c.jurisdiction} ${answers[j]!=null?'✓':''}</button>`).join('')}</div>
    <p class="note">Two fictional exercises from LawScape. Practice only. No gold or Ethics changes.</p>
    <h3>${escapeHTML(q.subject)}</h3><p class="micro">${escapeHTML(q.from)} · ${escapeHTML(q.role)}</p>
    <p>${escapeHTML(q.body)}</p>
    <div class="choices">${q.choices.map((c,j)=>`<button data-choice="${j}"><b>${'ABCD'[j]}</b><span>${escapeHTML(c.text)}</span></button>`).join('')}</div>
    <div id="feedback" aria-live="polite"></div>
    <div class="links"><button id="readRule">Read the local Rule 4.4 →</button>${link(caseUrl(id),'Publisher PDF')}</div>
    <p class="note">${escapeHTML(q.sourceNote)} Independent practitioner approval is unrecorded.</p>`);
  $('#readRule').onclick=()=>shelves(id,'4.4');
  function reveal(j,scroll) {
    answers[i]=j;
    const correct = q.choices[j].grade==='correct';
    all('[data-choice]').forEach((b,n)=>{
      b.disabled = true;
      if(q.choices[n].grade==='correct') b.className='correct';
      else if(n===j) b.className='miss';
    });
    const done = answers[1-i]!=null;
    $('#feedback').innerHTML = `<h3>${correct?'That matches the key.':'Review the highlighted choice.'}</h3>
      <p>${escapeHTML(q.explanation)}</p><strong>${escapeHTML(q.rule)}</strong>
      ${done?`<h3>What changed?</h3><p>The California example asks how much you can read once privilege and the error are apparent. The New York example asks what notice Rule 4.4(b) requires. Other law may impose additional duties. Compare both sources before drawing a broader conclusion.</p>
      <div class="links">${link(caseUrl('california'),'California 4.4')} ${link(caseUrl('newyork'),'New York 4.4(b)')}</div>`:''}
      <div class="links"><button data-case="${1-i}">${done?'Review':'Try'} ${data.cases[1-i].jurisdiction} →</button><button id="retry">Try again</button></div>`;
    $('#retry').onclick = () => { delete answers[i]; practice(i); };
    if(scroll) $('#feedback').scrollIntoView({block:'nearest'});
  }
  all('[data-choice]').forEach(b=>b.onclick=()=>reveal(Number(b.dataset.choice),true));
  if(answers[i]!=null) reveal(answers[i],false);
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-panel],[data-case],[data-shelf]');
  if (!b) return;
  const action = b.dataset.panel;
  if (action==='ask') return ask();
  if (action==='roadmap') return roadmap();
  if (!data) {
    try { data = await fromSource(); }
    catch {
      page('error','Local preview','Open the offline tour', '<p>Use the bundled copy to search the shelves from disk.</p><div class="links"><a href="LawScape-Astra.html#room">Open LawScape-Astra.html →</a></div>');
      return;
    }
  }
  if (b.dataset.shelf) return shelves(b.dataset.shelf);
  if (b.dataset.case) return practice(Number(b.dataset.case));
  ({shelves,practice,world,atlas})[action]();
});
go();
