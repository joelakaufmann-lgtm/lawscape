import { downloadChat } from './chat-export.js';
import { chiefQuestions } from '../data/chief-lessons.js';
import { JUSTICE_QUESTIONS } from '../data/justice-questions.js';
import { practiceReply } from '../data/justice-practice.js';
import { JUSTICE_SOURCES, justiceCitation, officialOpinion, spokenJusticeReply, writingIntro } from '../data/justice-sources.js';
import { askJustice } from '../online/client.js';
import { showSpeech, dismissSpeech } from './speech.js';
import { justiceReader, voiceHint } from '../audio/justice.js';

const failures = {
  disabled: 'Live answers are off. You can still read the opinion.',
  expired: 'Your sign-in expired. Sign in again to ask a new question.',
  busy: 'Another question is still being answered. Please wait a moment.',
  duplicate: 'That question has already been submitted.',
  closed: 'This Justice is no longer here. Check the bench directory at recess.',
  quota: 'Today’s question allowance is used up. It resets at midnight UTC.',
  timeout: 'The answer took too long. Your question is back in the box.',
  network: 'The connection was interrupted. Your question is back in the box.',
  provider_error: 'The service could not answer just now. Please try again.',
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function sourceBlock(source, primary=false) {
  const block = element('div', 'jc-source');
  const intro = element('div', 'jc-author');
  intro.textContent=primary?writingIntro(source):source.credit+' · '+source.short;
  const quote = element('blockquote', '', '“' + source.quote + '”');
  const link = element('a', '', [source.caption, source.credit, source.pin].join(' · ') + ' ↗');
  link.href = quote.cite = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  block.append(intro, quote, link);
  return block;
}

function clerkBlock(leads) {
  const block=element('div','jc-clerk');
  block.append(element('strong','','Law clerk · Further research'));
  const records=leads?.filter(item=>/^https:\/\/www\.courtlistener\.com\/opinion\/\d+\/[\w-]*\/?$/.test(item?.url))||[];
  block.append(element('p','',records.length?'CourtListener search results. Check the opinions before relying on them.':'Check the controlling jurisdiction, decision date and later treatment on CourtListener.'));
  for(const item of records.length?records:[{url:'https://www.courtlistener.com/',title:'Search CourtListener'}]){
    const link=element('a','',item.title+(item.date?' · '+item.date:'')+' ↗');
    link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
    block.append(link);
  }
  return block;
}

// Keep the court visible. The server supplies the firm chat pair, while
// this composer owns the local pending state and the citation disclosure.
// Volatile only. A recess ending never commits an unfinished question.
const drafts=new Map();
export function clearJusticeDrafts(){drafts.clear();}
export function openJusticeChat(body, def, { live, shared, actor, player, canAsk, mootActive, onBench, onPreside, onClose }) {
  const id = def.justiceId;
  const guide = JUSTICE_SOURCES[id];
  const reader = justiceReader();
  const groups = guide.historical ? chiefQuestions(guide) : JUSTICE_QUESTIONS[id];
  const transcript = [];
  const next = { turns: 0, hypotheticals: 0, aiCases: 0 };
  let pending = null, disposed = false, activeGroup = null, previous;
  let available = canAsk();
  body.innerHTML = `
    <section class="justice-chat" aria-label="Ask a Justice">
      <div class="jc-thread">
        <div class="jc-bar"><strong></strong>
          <button type="button" class="jc-listen" hidden title="Read this answer in a synthetic voice. Your browser may process speech online.">▶ Listen</button>
          <button type="button" class="jc-save" disabled title="Download completed exchanges with citations to this device">Save chat</button>
          <button type="button" class="jc-bench">Meet the justices</button>
          <button type="button" class="jc-done">Done</button>
        </div>
        <details class="jc-scroll"><summary>Case and sources</summary>
          <div class="jc-pages" tabindex="0" aria-label="Opinion excerpts and answers">
            <div class="jc-start"><h3></h3><p></p></div>
            <div class="jc-log" role="log" aria-label="Conversation"></div>
          </div>
        </details>
        <div class="jc-thinking" role="status" aria-atomic="true"></div>
        <form class="jc-form" autocomplete="off">
          <div class="jc-choices">
            <button type="button" data-group="turns">Case question</button>
            <button type="button" data-group="hypotheticals">Hypothetical</button>
            <button type="button" data-group="aiCases">AI scenario</button>
          </div>
          <div class="jc-compose">
            <textarea id="justice-question" rows="2" maxlength="500" spellcheck="false" enterkeyhint="send" aria-describedby="justice-notice"></textarea>
            <button type="submit" class="jc-send">Send</button>
            <button type="button" class="jc-cancel" hidden>Cancel</button>
          </div>
          <div class="jc-note" id="justice-notice"></div>
        </form>
      </div>
    </section>`;
  const $ = selector => body.querySelector(selector);
  const root = $('.justice-chat'), form = $('.jc-form'), input = $('#justice-question');
  const log = $('.jc-log'), scroll = $('.jc-scroll'), pages = $('.jc-pages'), thinking = $('.jc-thinking');
  const notice = $('.jc-note'), send = $('.jc-send'), cancel = $('.jc-cancel');
  const listen = $('.jc-listen');
  function stopAnswer() {
    reader.stop();
    listen.textContent = '▶ Listen';
  }
  function hideVoice() { if (document.hidden) stopAnswer(); }
  document.addEventListener('visibilitychange', hideVoice);
  const buttons = [...form.querySelectorAll('[data-group]')];
  // A transcript can reflow as the opinion font loads or the phone rotates.
  // Follow the new reply until the player scrolls back to an earlier turn.
  let anchor=null, anchoredAt=0;
  function alignReply(){
    if (!anchor || !scroll.open || disposed) return;
    pages.scrollTop=anchor.offsetTop-6;
    anchoredAt=pages.scrollTop;
  }
  const transcriptSize=new ResizeObserver(alignReply);
  transcriptSize.observe(log);
  pages.onscroll=()=>{if(Math.abs(pages.scrollTop-anchoredAt)>1)anchor=null;};
  const speaker = guide.title + (guide.historical ? ' · Statue guide' : ' · Robot simulation');
  const save = $('.jc-save');
  save.onclick = () => downloadChat(speaker,transcript);
  $('.jc-bar strong').textContent=speaker;
  $('.jc-start h3').textContent = guide.caption;
  $('.jc-start p').textContent = guide.facts;
  if (guide.historical) {
    const limit = guide.count===1?'Evidence only':guide.count===3?'Preliminary comparison':'Selected historical writings';
    $('.jc-start').prepend(element('p','jc-mode',def.note),element('strong','',limit+' · '+guide.count+' '+(guide.count===1?'opinion':'opinions')));
  }
  const citations=Object.keys(guide.passages).map(key=>justiceCitation(id,key));
  for(const source of citations)$('.jc-start').append(sourceBlock(source));
  // Keep a direct, page-specific link outside the scrolling excerpts.
  const reading=element('div','jc-reading');
  const opinion=element('a','jc-primary','Read the opinion ↗');
  opinion.href=citations[0].url;
  opinion.target='_blank';
  opinion.rel='noopener noreferrer';
  opinion.setAttribute('aria-label','Read the opinion in '+guide.caption+' in a new tab');
  reading.append(opinion,element('span','',guide.short+' · '+citations[0].pin));
  scroll.before(reading);
  if(!live)$('summary').textContent='Case facts and excerpts';
  showSpeech('justice',actor,guide.title,def.greeting);
  $('.jc-bench').onclick = onPreside || onBench;
  $('.jc-bench').hidden = !onBench && !onPreside;
  if (guide.historical) $('.jc-bench').textContent='Bust directory';
  if (onPreside) $('.jc-bench').textContent = 'Ask to preside';
  $('.jc-done').onclick = onClose;
  input.setAttribute('aria-label', 'Ask ' + guide.title + ' a question');
  if(live)input.value=drafts.get(id)||'';
  input.placeholder='Ask about an opinion or try a hypothetical…';
  body.scrollTop = 0;

  function controls() {
    const busy = !!pending;
    listen.hidden = busy || !previous;
    listen.disabled = !available;
    input.readOnly = busy || !live || !available;
    send.hidden = busy;
    send.disabled = busy || !available || !live || !input.value.trim();
    $('.jc-compose').hidden = !live;
    reading.hidden=live;
    root.setAttribute('aria-label',live?'Ask a Justice':'Guided conversation');
    cancel.hidden = !busy;
    for (const button of buttons) {
      const group = button.dataset.group;
      const change = group !== 'turns' && activeGroup === group;
      button.disabled = busy || !available;
      if (guide.count===1 && group==='hypotheticals') {
        button.textContent='Check attribution';
        continue;
      }
      button.textContent = !live ? ['Ask about the case','Try a hypothetical','Follow up'][buttons.indexOf(button)]
        : change ? 'Change the facts' : group === 'aiCases' ? 'AI scenario'
        : group === 'turns' ? 'Case question' : 'Hypothetical';
    }
    notice.textContent = !available ? (mootActive?.() ? 'Questions resume after the live argument.' : 'Court is assembling. New questions resume at recess.')
      : live ? 'Answered questions appear in firm chat. Players can save chat. Use fictional facts only.'
      : 'Guided practice · Choose a question. Custom questions require a live firm.';
  }

  for (const button of buttons) button.onclick = () => {
    if (pending || !available) return;
    if (!live) {
      stopAnswer();
      const reply = practiceReply(id,buttons.indexOf(button));
      previous = reply;
      opinion.href=reply.source.url;
      reading.querySelector('span').textContent=reply.source.short+' · '+reply.source.pin;
      $('.jc-start').hidden = true;
      while (log.childElementCount >= 20) { log.firstChild.remove(); log.firstChild.remove(); }
      const row = element('article','jc-mine');
      row.append(element('small','','You'),element('p','',reply.question));
      log.append(row);
      addReply(reply, reply.question);
      scroll.open = false;
      thinking.textContent = reply.question;
      showSpeech('justice',actor,speaker,reply.text);
      controls();
      return;
    }
    activeGroup = button.dataset.group;
    const options = groups[activeGroup];
    const current = options.indexOf(input.value);
    input.value = options[current < 0 ? next[activeGroup] : (current + 1) % options.length];
    controls();
    if (live) { input.focus({ preventScroll: true }); input.select(); }
  };
  input.oninput = () => { activeGroup = null; controls(); };

  function addReply(result, question) {
    // Only this player's validated server reply. Never narrate a draft,
    // another player's exchange, or messages received from the room.
    listen.onclick = () => {
      if (reader.playing) return stopAnswer();
      thinking.textContent = '';
      listen.textContent = '■ Stop';
      if (!reader.play(id, spokenJusticeReply(result), status => {
        stopAnswer();
        if (status === 'error') thinking.textContent = 'Voice unavailable. Read the exchange below.';
      })) {
        stopAnswer();
        thinking.textContent = voiceHint() || 'Voice unavailable. Read the exchange below.';
      }
    };
    const row = element('article', 'jc-answer');
    const who = element('small', '', speaker);
    const analogy = result.mode === 'analogy';
    if (analogy) who.append(element('span', 'jc-mode', ' · Hypothetical'));
    const provider = result.practice ? 'Guided practice' : result.stub ? 'Test' :
      result.model === 'claude-fable-5-2' ? 'AI · Fable 5.2' : result.model === 'claude-opus-5-5' ? 'AI · Opus 5.5' : 'AI';
    who.append(element('span', 'jc-mode', ' · ' + provider));
    const text = element('p', '', result.text);
    row.append(who);
    if(result.profile) row.append(element('p','jc-profile','Reading profile · '+result.profile));
    transcript.push({name:'You',text:question},{name:who.textContent,text:spokenJusticeReply(result),
      profile:result.profile,source:result.source,references:result.references});
    save.disabled=false;
    if (result.source) row.append(sourceBlock(result.source,true));
    row.append(text);
    for(const reference of result.references||[])row.append(sourceBlock(reference));
    const clerk=['unsupported','limited'].includes(result.mode);
    if(clerk)row.append(clerkBlock(result.leads));
    log.append(row);
    $('summary').textContent=(clerk?'Law clerk · ':'')+(result.source?(result.profile?'Profile and exchange · ':'Read exchange · ')+(1+(result.references?.length||0))+' cited passage'+(result.references?.length?'s':''):'Read exchange');
    scroll.ontoggle=()=>{
      anchor=row.querySelector('.jc-clerk') || row;
      alignReply();
    };
    if(clerk)scroll.open=true;
  }

  function finish(request, result, error) {
    if (disposed || pending !== request) return;
    clearTimeout(request.timer);
    pending = null;
    thinking.textContent = '';
    dismissSpeech('question');
    dismissSpeech('justice');
    if (error) {
      request.row.remove();
      $('.jc-start').hidden=!!log.childElementCount;
      input.value = request.question;
      if (error === 'disabled') live = false;
      thinking.textContent = failures[error] || failures.provider_error;
    } else {
      if (request.group) {
        const options = groups[request.group];
        next[request.group] = (options.indexOf(request.question) + 1) % options.length;
      }
      previous={question:request.question,passageId:result.passageId||''};
      drafts.delete(id);
      input.value = '';
      input.placeholder = 'Ask a follow-up or change the facts…';
      addReply(result, request.question);
      const label=result.stub?'Test':'AI';
      showSpeech('justice',actor,speaker+' · '+label+(result.mode==='analogy'?' · Hypothetical':''),spokenJusticeReply(result));
    }
    controls();
  }
  function stop() {
    if (!pending) return;
    dismissSpeech('question');dismissSpeech('justice');
    const request = pending;
    pending = null;
    clearTimeout(request.timer);
    request.controller.abort();
    request.row.remove();
    input.value = request.question;
    thinking.textContent = '';
    $('.jc-start').hidden = !!log.childElementCount;
    controls();
  }
  cancel.onclick = () => {
    stop();
    thinking.textContent = shared ? 'Stopped waiting. A submitted answer may still appear in firm chat.' : 'Cancelled.';
    input.focus({ preventScroll: true });
  };

  async function submit() {
    const question = input.value.trim();
    if (!live || !question || disposed || pending || !canAsk()) return;
    stopAnswer();
    const row = element('article', 'jc-mine');
    row.append(element('small', '', 'You'), element('p', '', question));
    $('.jc-start').hidden = true;
    while (log.childElementCount >= 20) { log.firstChild.remove(); log.firstChild.remove(); }
    log.append(row);
    const request = { row, question, group: activeGroup, controller: new AbortController() };
    pending = request;
    input.value = '';
    scroll.open=false;
    dismissSpeech('justice');
    thinking.textContent = guide.title+' is thinking…';
    showSpeech('justice',actor,guide.title,thinking.textContent);
    showSpeech('question',player,'You',question);
    controls();
    const started = performance.now();
    request.timer = setTimeout(() => {
      request.controller.abort();
      finish(request, null, 'timeout');
    }, 29000);
    try {
      const requestId = crypto.randomUUID();
      const reply = await askJustice(id,question,requestId,request.controller.signal,previous);
      const data = reply.data;
      if (reply.expired) return finish(request, null, 'expired');
      if (!reply.ok || !data?.ok) return finish(request, null, data?.code || 'provider_error');
      if (data.requestId !== requestId || data.justiceId !== id || !data.text
          || (data.source && !officialOpinion(data.source.url))
          || (data.references && (!Array.isArray(data.references) || data.references.some(r=>!officialOpinion(r?.url))))
          || (data.leads && !Array.isArray(data.leads))) {
        return finish(request, null, 'provider_error');
      }
      if (pending !== request || disposed) return;
      // Let the player see the thinking status even on a very fast response.
      clearTimeout(request.timer);
      request.timer = setTimeout(() => finish(request, data), Math.max(0, 850 - (performance.now() - started)));
    } catch { finish(request, null, 'network'); }
  }
  form.onsubmit = e => { e.preventDefault(); submit(); };
  input.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) submit();
    }
  };
  controls();
  (live ? input : opinion).focus({ preventScroll: true });
  return {
    historical: !!guide.historical,
    refresh() {
      if (available !== canAsk()) {
        available = canAsk();
        if (!available) stopAnswer();
        controls();
      }
    },
    close() {
      document.removeEventListener('visibilitychange', hideVoice);
      stopAnswer();
      dismissSpeech('question');dismissSpeech('justice');
      disposed = true;
      transcriptSize.disconnect();
      stop();
      if(live)drafts.set(id,input.value);
      input.value = '';
      root.remove();
    },
  };
}
