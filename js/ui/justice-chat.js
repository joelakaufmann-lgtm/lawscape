import { JUSTICE_QUESTIONS, preparedAnswer } from '../data/justice-questions.js';
import { JUSTICE_SOURCES, justiceCitation } from '../data/justice-sources.js';
import { askJustice } from '../online/client.js';
import { showSpeech, dismissSpeech } from './speech.js';

const failures = {
  disabled: 'Custom questions are off. The suggested questions still work.',
  expired: 'Your sign-in expired. Sign in again to ask a new question.',
  busy: 'Another question is still being answered. Please wait a moment.',
  duplicate: 'That question has already been submitted.',
  closed: 'Custom questions are available on the courtroom floor during recess.',
  quota: 'Today’s question allowance is used up. It resets at midnight UTC. Suggestions still work.',
  timeout: 'The answer took too long. Your question is back in the box.',
  network: 'The connection was interrupted. Your question is back in the box.',
  unsupported: 'The selected writings don’t support an answer. Try a different question or choose a suggestion.',
  provider_error: 'The service could not answer just now. You can still try the suggested questions.',
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function sourceBlock(title, source) {
  const block = element('div', 'jc-source');
  const intro = element('div', 'jc-author');
  intro.append('As ' + title + ' wrote in ', element('em', '', source.short), source.context);
  const quote = element('blockquote', '', '“' + source.quote + '”');
  const link = element('a', '', [source.caption, source.credit, source.pin].join(' · ') + ' ↗');
  link.href = quote.cite = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  block.append(intro, quote, link);
  return block;
}

// Keep the court visible. The server supplies the firm chat pair, while
// this composer owns the local pending state and the citation disclosure.
export function openJusticeChat(body, def, { live, shared, actor, player, canAsk, onBench, onClose }) {
  const id = def.justiceId;
  const guide = JUSTICE_SOURCES[id];
  const groups = JUSTICE_QUESTIONS[id];
  const next = { turns: 0, hypotheticals: 0, aiCases: 0 };
  let pending = null, disposed = false, activeGroup = null;
  let available = canAsk();
  body.innerHTML = `
    <section class="justice-chat" aria-label="Ask a Justice">
      <div class="jc-thread">
        <div class="jc-bar"><strong></strong>
          <button type="button" class="jc-bench">Meet the justices</button>
          <button type="button" class="jc-done">Done</button>
        </div>
        <details class="jc-scroll"><summary>Case and sources</summary>
          <div class="jc-start"><h3></h3><p></p></div>
          <div class="jc-log" role="log" aria-label="Conversation"></div>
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
  const log = $('.jc-log'), scroll = $('.jc-scroll'), thinking = $('.jc-thinking');
  const notice = $('.jc-note'), send = $('.jc-send'), cancel = $('.jc-cancel');
  const buttons = [...form.querySelectorAll('[data-group]')];
  const speaker = guide.title + ' · Robot';
  $('.jc-bar strong').textContent=guide.title+' · Robot · '+(shared?'Firm Q&A':'Solo practice');
  $('.jc-start h3').textContent = guide.caption;
  $('.jc-start p').textContent = guide.facts;
  showSpeech('justice',actor,guide.title,def.greeting);
  $('.jc-bench').onclick = onBench;
  $('.jc-done').onclick = onClose;
  input.setAttribute('aria-label', 'Ask ' + guide.title + ' a question');
  input.value = groups.turns[0].q;
  input.placeholder = live ? 'Ask about an opinion or try a hypothetical…' : 'Choose another suggestion above';
  body.scrollTop = 0;

  function controls() {
    const busy = !!pending;
    input.readOnly = busy || !live || !available;
    send.hidden = busy;
    send.disabled = busy || !available || !input.value.trim();
    cancel.hidden = !busy;
    for (const button of buttons) {
      const group = button.dataset.group;
      const change = group !== 'turns' && activeGroup === group;
      button.disabled = busy || !available;
      button.textContent = change ? 'Change the facts' : group === 'aiCases' ? 'AI scenario'
        : group === 'turns' ? 'Case question' : 'Hypothetical';
    }
    notice.textContent = !available ? 'Court is assembling. New questions resume at recess.'
      : !shared ? 'Solo practice · Choose a suggestion. Custom questions are available online.'
      : 'Everyone in the firm can see your question and the answer. '+(live?'Custom questions go to Anthropic. Leave out client details.':'Suggestions only. Custom questions are off.');
    notice.textContent += ' Educational simulation.';
  }

  for (const button of buttons) button.onclick = () => {
    if (pending || !available) return;
    activeGroup = button.dataset.group;
    const options = groups[activeGroup];
    const current = options.findIndex(t => t.q === input.value);
    input.value = options[current < 0 ? next[activeGroup] : (current + 1) % options.length].q;
    controls();
    if (live) { input.focus({ preventScroll: true }); input.select(); }
  };
  input.oninput = () => { activeGroup = null; controls(); };

  function addReply(result, local) {
    const row = element('article', 'jc-answer');
    const who = element('small', '', speaker);
    const analogy = result.mode === 'analogy';
    if (analogy) who.append(element('span', 'jc-mode', ' · Hypothetical'));
    if (!local) who.append(element('span', 'jc-mode', result.stub ? ' · Test' : ' · AI'));
    const text = element('p', '', result.text);
    row.append(who);
    if (result.source) {
      const evidence = sourceBlock(guide.title, result.source);
      if (analogy) row.append(text, evidence);
      else row.append(evidence, text);
    } else row.append(text);
    log.append(row);
    $('summary').textContent=result.source?'Read exchange · '+result.source.short+' · '+result.source.pin:'Read exchange';
    scroll.scrollTop=0;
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
      input.value = request.question;
      if (error === 'disabled') live = false;
      thinking.textContent = failures[error] || failures.provider_error;
      scroll.scrollTop = scroll.scrollHeight;
    } else {
      if (request.group) {
        const options = groups[request.group];
        next[request.group] = (options.findIndex(t => t.q === request.question) + 1) % options.length;
      }
      addReply(result, !!request.group);
      const label=result.stub?'Test':request.group?'Prepared':'AI';
      showSpeech('justice',actor,guide.title+' · '+label+(result.mode==='analogy'?' · Hypothetical':''),result.text);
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
    if (!question || disposed || pending || !canAsk()) return;
    const local = preparedAnswer(id, question);
    if (!local && !live) return;
    activeGroup = Object.keys(groups).find(group => groups[group].some(t => t.q === question));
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
    showSpeech('justice',actor,guide.title,'Justice Joel is thinking…');
    showSpeech('question',player,'You',question);
    thinking.textContent = 'Justice Joel is thinking…';
    controls();
    scroll.scrollTop = scroll.scrollHeight;
    if (local && !shared) {
      request.timer = setTimeout(() => finish(request, { ...local, source: justiceCitation(id, local.passageId) }), 1200);
      return;
    }
    const started = performance.now();
    request.timer = setTimeout(() => {
      request.controller.abort();
      finish(request, null, 'timeout');
    }, 25000);
    try {
      const requestId = crypto.randomUUID();
      const suggestion=Object.values(groups).flat().findIndex(item=>item.q===question);
      const reply = await askJustice(id,question,requestId,request.controller.signal,suggestion);
      const data = reply.data;
      if (reply.expired) return finish(request, null, 'expired');
      if (!reply.ok || !data?.ok) return finish(request, null, data?.code || 'provider_error');
      if (data.requestId !== requestId || data.justiceId !== id || !data.text
          || (data.source && !/^https:\/\/(?:www\.supremecourt\.gov|www\.govinfo\.gov)\/.+\.pdf#page=\d+$/.test(data.source.url))) {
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
  (live ? input : send).focus({ preventScroll: true });
  if (live) input.select();
  return {
    refresh() {
      if (available !== canAsk()) { available = canAsk(); controls(); }
    },
    close() {
      dismissSpeech('question');dismissSpeech('justice');
      disposed = true;
      stop();
      input.value = '';
      root.remove();
    },
  };
}
