import { ARGUMENT_DOCKET, arguedOn, argumentRequest, findArguments } from '../data/argument-requests.js';

// Keep the desk mounted so returning preserves its bookmark, actions and focus.
// This flow never starts playback or sends a courtroom join message.
export function openArgumentRequests(dialog,opener) {
  const offer=dialog.querySelector('.arg-offer');
  const cancel=dialog.oncancel;
  const panel=document.createElement('section');
  panel.className='arg-request';
  panel.innerHTML=`
    <header><div class="arg-rubric">Great Hall · Information Desk</div>
      <button type="button" data-desk>Back to desk</button></header>
    <h1 id="arg-request-heading" tabindex="-1">Request an oral argument</h1>
    <section data-browse>
      <p>Which case should we bring to the Supreme Court of Mars?</p>
      <label class="arg-request-label">Search the 2026 Term
        <input type="search" placeholder="Case name, docket or date" autocomplete="off">
      </label>
      <div class="arg-request-summary"><span role="status"></span>
        <button type="button" data-other>Request a different case</button></div>
      <div class="arg-docket" aria-label="Arguments available to request" role="group"></div>
      <p data-empty hidden>No matches. Try a shorter search or request a different case.</p>
    </section>
    <form hidden>
      <p>Use the public case name. Leave out private information.</p>
      <label class="arg-request-label">Case name
        <input name="caption" autocomplete="off" maxlength="150" required placeholder="Petitioner v. Respondent">
      </label>
      <label class="arg-request-label">Docket number (optional)
        <input name="docket" autocomplete="off" maxlength="38" placeholder="24-1234">
      </label>
      <p role="alert" hidden></p>
      <div class="arg-choices"><button type="button" data-list>Back to list</button>
        <button class="arg-primary" type="submit">Preview request</button></div>
    </form>
    <section data-review hidden>
      <div class="arg-request-paper">
        <div class="arg-rubric">Request preview</div>
        <h2 tabindex="-1"></h2>
        <p data-date></p>
        <p data-sources><a target="_blank" rel="noopener noreferrer">Court audio ↗</a>
          <a target="_blank" rel="noopener noreferrer">Transcript PDF ↗</a></p>
        <p>Ask the developers to create this hearing with the original recording and synchronized transcript for solo and multiplayer.</p>
      </div>
      <p>Nothing has been sent. <a data-existing target="_blank" rel="noopener noreferrer">Check existing requests ↗</a> or review your draft on GitHub. Only you can submit it. Posted issues are public.</p>
      <div class="arg-choices">
        <button type="button" data-edit></button>
        <button type="button" data-copy>Copy request</button>
        <a class="arg-send" target="_blank" rel="noopener noreferrer">Review on GitHub ↗</a>
      </div>
      <p data-result role="status"></p>
      <textarea readonly hidden aria-label="Request text for manual copying" rows="5"></textarea>
    </section>`;
  const get=selector=>panel.querySelector(selector);
  const browse=get('[data-browse]'), form=get('form'), review=get('[data-review]');
  const search=get('input[type=search]'), list=get('.arg-docket');
  const result=get('[data-result]'), copy=get('textarea'), edit=get('[data-edit]');
  const heading=get('h1');
  let back;
  function desk() {
    panel.remove();
    offer.hidden=false;
    dialog.oncancel=cancel;
    dialog.setAttribute('aria-labelledby','argument-heading');
    opener.focus();
  }
  function show(view,focus,previous) {
    for(const page of [browse,form,review])page.hidden=page!==view;
    back=previous;
    dialog.scrollTop=0;
    focus.focus();
  }
  function preview(entry,previous) {
    const draft=argumentRequest(entry);
    get('h2').textContent=entry.title.trim();
    get('[data-date]').textContent=[entry.docket?'No. '+entry.docket:'',entry.date?arguedOn(entry.date):''].filter(Boolean).join(' · ');
    const sources=get('[data-sources]');
    sources.hidden=!entry.audio;
    if(entry.audio) {
      sources.firstElementChild.href=entry.audio;
      sources.lastElementChild.href=entry.transcript;
    }
    get('[data-existing]').href=draft.search;
    get('.arg-send').href=draft.issue;
    edit.textContent=previous===manual?'Edit case':'Back to list';
    edit.onclick=previous;
    copy.value=draft.subject+'\n\n'+draft.body;
    copy.hidden=true;
    result.textContent='';
    show(review,get('h2'),previous);
  }
  function render() {
    const matches=findArguments(search.value);
    get('[role=status]').textContent=matches.length+' of '+ARGUMENT_DOCKET.length+' arguments';
    get('[data-empty]').hidden=matches.length!==0;
    list.hidden=!matches.length;
    list.replaceChildren();
    for(const entry of matches) {
      const button=document.createElement('button');
      button.type='button';
      const caption=document.createElement('span'), meta=document.createElement('small');
      caption.textContent=entry.title;
      meta.textContent='No. '+entry.docket+' · '+arguedOn(entry.date);
      button.append(caption,meta);
      button.onclick=()=>preview(entry,()=>show(browse,button,desk));
      list.append(button);
    }
    list.scrollTop=0;
  }
  const other=get('[data-other]');
  const returnToList=()=>show(browse,other,desk);
  function manual() { show(form,form.elements.caption,returnToList); }
  other.onclick=manual;
  get('[data-list]').onclick=returnToList;
  form.onsubmit=event=>{
    event.preventDefault();
    const error=get('[role=alert]');
    error.hidden=true;
    const title=form.elements.caption.value.trim(), docket=form.elements.docket.value.trim().replace(/^no\.\s*/i,'');
    try {
      const match=ARGUMENT_DOCKET.find(item=>item.docket===docket && item.title.toLowerCase()===title.toLowerCase());
      preview(match||{title,docket},manual);
    } catch(err) {
      error.textContent=err.message;
      error.hidden=false;
      (title?form.elements.docket:form.elements.caption).focus();
    }
  };
  get('[data-copy]').onclick=async()=>{
    try {
      await navigator.clipboard.writeText(copy.value);
      result.textContent='Request copied. Nothing has been sent.';
    } catch {
      result.textContent='Select and copy the request below.';
      copy.hidden=false;
      copy.focus();
      copy.select();
    }
  };
  get('[data-desk]').onclick=desk;
  search.oninput=render;
  offer.hidden=true;
  dialog.append(panel);
  dialog.setAttribute('aria-labelledby',heading.id);
  dialog.oncancel=event=>{event.preventDefault();back();};
  render();
  show(browse,heading,desk);
}
