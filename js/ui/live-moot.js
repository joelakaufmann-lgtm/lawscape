import { mootCases, mootPacket, mootQuestions, mootAdvocate, runMoot } from '../data/live-moot.js';
import { MOOT_CHARS, MOOT_INPUTS } from '../data/moot-limits.js';
import { mootStage } from '../world/moot-stage.js';
import { mootAudio } from '../audio/moot.js';

const markup = `
  <header class="moot-head">
    <div><div class="arg-rubric" data-moot-kicker>Supreme Court of Mars · Ask Supreme Court 0.3.1</div>
      <h1 id="moot-title" tabindex="-1" autofocus>Take the lectern</h1></div>
    <button data-moot-exit>Cancel</button>
  </header>
  <div class="moot-alert" data-moot-end hidden>
    <span>End the argument for everyone and clear the transcript?</span>
    <button data-moot-stay>Keep arguing</button>
    <button class="arg-primary" data-moot-confirm>End argument</button>
  </div>
  <div class="moot-alert" data-moot-error role="alert" hidden></div>
  <section class="moot-setup">
    <label>Case<select data-moot-case></select></label>
    <p data-moot-issue></p>
    <label>Format<select data-moot-format disabled>
      <option value="branch">Answer a transcript question, then take follow-ups</option>
      <option value="short">Short drill · Three questions from the briefs</option>
      <option value="round">Individual round · One turn per Justice</option>
      <option value="full">Full argument · Opening, questions and rebuttal</option>
    </select></label>
    <label>First question<select data-moot-turn></select></label>
    <label>Counsel<select data-moot-role></select></label>
    <label hidden>Reserve for rebuttal<select data-moot-reserve></select></label>
    <p class="moot-disclosure" data-moot-note></p>
    <small>Questions with a Court audio clip play the original recording. The robot Justices read other questions in synthetic voices. Your browser may use an online speech service.</small>
    <button class="arg-primary" data-moot-start disabled>Loading case…</button>
  </section>
  <section class="moot-floor" hidden>
    <div class="moot-scene">
      <canvas aria-label="Counsel at the lectern before the robot bench"></canvas>
      <div class="moot-tools">
        <div role="group" aria-label="Camera">
          <button data-view-choice="lectern" aria-pressed="true">Lectern</button>
          <button data-view-choice="bench" aria-pressed="false">Bench</button>
          <button data-view-choice="gallery" aria-pressed="false">Gallery</button>
        </div>
        <span data-moot-audience></span>
      </div>
      <div class="moot-caption">
        <div aria-live="polite" aria-atomic="true">
          <div class="arg-rubric" data-moot-speaker></div>
          <p data-moot-question></p>
        </div>
        <div class="moot-tools">
          <a data-moot-source target="_blank" rel="noopener noreferrer"></a>
          <div>
            <button data-moot-replay>Replay</button>
            <button data-moot-voices>Voices on</button>
          </div>
        </div>
        <small data-moot-sound role="status"></small>
      </div>
    </div>
    <div class="moot-notes">
      <header>
        <div class="arg-rubric" data-moot-phase></div>
        <h2 data-moot-counsel></h2>
        <p data-moot-advocate></p>
        <details><summary>Case question</summary><p data-moot-context></p></details>
      </header>
      <div class="moot-transcript" role="log" aria-label="Submitted exchanges" tabindex="0" data-moot-history></div>
      <div class="moot-compose" hidden>
        <label for="moot-answer">Your answer</label>
        <span data-moot-count></span>
        <textarea id="moot-answer" data-moot-draft rows="4" maxlength="${MOOT_CHARS}" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="May it please the Court…"></textarea>
        <div class="moot-tools">
          <button class="arg-primary" data-moot-submit>Submit answer</button>
          <button data-moot-pass>Pass</button>
          <button data-moot-yield>Yield time</button>
        </div>
        <small data-moot-help></small>
      </div>
      <p class="moot-status" data-moot-status></p>
    </div>
  </section>`;

function clock(seconds) {
  const t = Math.ceil(seconds);
  return Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
}

// The server distributes accepted moves, never peer-authored HTML, audio
// or instructions to the bench. Solo uses the identical reducer and stage.
export function openLiveMoot({me, watch, send, look, onJoin, onClose}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'argument live-moot';
  dialog.setAttribute('aria-labelledby','moot-title');
  dialog.innerHTML = markup;
  const find = selector => dialog.querySelector(selector);
  const get = key => find('[data-moot-' + key + ']');
  const write = (key, text) => { get(key).textContent = text; };
  const setup = find('.moot-setup'), floor = find('.moot-floor');
  const cases = get('case'), format = get('format'), role = get('role');
  const turn = get('turn'), reserve = get('reserve'), start = get('start');
  const draft = get('draft'), history = get('history'), canvas = find('canvas');
  const audio = mootAudio(dialog);
  const online = !!send;
  let papers, session, hearing, stage, pending, frame, lastDraw, selected, calendar;
  let view = 'lectern', loading = 0, acknowledgement;

  function close(notice, departed = false) {
    if (!dialog.open) return;
    if (session && online && !departed) send({op:watch?'leave':'end', id:session.id});
    clearTimeout(acknowledgement);
    cancelAnimationFrame(frame);
    stage?.stop();
    audio.close();
    dialog.close();
    dialog.remove();
    onClose(!!session, notice);
  }
  function requestExit() {
    if (!session || watch || (!online && !hearing?.step)) return close();
    if (!get('end').hidden) return stay();
    get('end').hidden = false;
    dialog.scrollTop = 0;
    get('stay').focus();
  }
  function stay() {
    get('end').hidden = true;
    (hearing?.step ? draft : get('exit')).focus();
  }
  if (!online) find('[data-moot-end] span').textContent = 'End practice and clear this transcript?';
  get('exit').onclick = requestExit;
  get('stay').onclick = stay;
  get('confirm').onclick = () => close();
  dialog.oncancel = event => { event.preventDefault(); requestExit(); };
  dialog.onkeydown = event => event.stopPropagation();
  document.body.append(dialog);
  dialog.showModal();

  function error(message) {
    clearTimeout(acknowledgement);
    pending = null;
    write('error', message || '');
    get('error').hidden = !message;
    if (message) {
      dialog.scrollTop = 0;
      if (!session && watch) return close(message);
      if (!session && papers) {
        cases.disabled = format.disabled = turn.disabled = reserve.disabled = start.disabled = false;
        updateChoice();
      }
      controls();
    }
  }
  function sendAction(data) {
    error('');
    pending = data.op;
    if (!send(data)) return error('The courtroom is offline. Reconnect and try again.');
    // A stale revision cannot be accepted twice if the acknowledgement
    // was delayed. Keep the draft until the server advances the turn.
    acknowledgement = setTimeout(() => {
      if (pending === 'submit') error('Waiting for the firm. Your draft is still here. Try submitting again.');
      else close('No response from the courtroom. Try joining again.');
    }, 15000);
  }

  function updateChoice() {
    const {packet,record} = papers;
    const recorded = format.value === 'branch';
    const question = recorded && record.turns[Number(turn.value)-1];
    role.disabled = recorded;
    if (recorded) role.value = String(mootAdvocate(packet, question));
    const counsel = packet.advocates[role.value === 'all' ? 0 : Number(role.value)];
    const canReserve = format.value === 'full' && counsel.side === 'petitioner' && !counsel.amicus;
    reserve.parentElement.hidden = !canReserve;
    const limit = counsel.minutes <= 20 ? 3 : 5;
    if (reserve.options.length !== limit + 1) {
      reserve.replaceChildren(...Array.from({length:limit+1}, (_,i) => new Option(i+' min',i)));
      reserve.value = '3';
    }
    selected = {docket:packet.docket, format:format.value,
      advocate:role.value === 'all' ? 'all' : Number(role.value),
      reserve:canReserve ? Number(reserve.value) : 0,
      ...(recorded ? {turn:question.n} : {})};
  }
  async function choose() {
    const version = ++loading;
    try {
      start.disabled = true;
      papers = selected = null;
      error('');
      const item = calendar.find(c => c.docket === cases.value);
      format.options[0].disabled = item.scheduled;
      if (item.scheduled && format.value === 'branch') format.value = 'short';
      const recorded = format.value === 'branch';
      role.disabled = turn.disabled = reserve.disabled = true;
      turn.parentElement.hidden = !recorded;
      const loaded = await mootPacket(item.docket, recorded);
      if (!dialog.open || version !== loading) return;
      papers = loaded;
      const {packet,record} = papers;
      write('issue',packet.question);
      role.replaceChildren(...packet.advocates.map((a,i) => new Option(a.name + ' · ' + a.role, i)));
      if (format.value === 'full') role.add(new Option('All advocates in order', 'all'));
      if (recorded) {
        const questions = mootQuestions(record);
        turn.replaceChildren(...questions.map(q => new Option(
          (q.clip ? 'Court audio · ' : '') + q.n + ' · ' + q.speaker + ' · ' + q.text.slice(0,95), q.n)));
        if (packet.docket === '25-246') turn.value = '460';
        turn.disabled = false;
      }
      reserve.disabled = false;
      updateChoice();
      start.disabled = false;
      start.textContent = online ? 'Start live argument' : 'Step up to the lectern';
    } catch (e) { if (version === loading) error(e.message); }
  }
  cases.onchange = format.onchange = choose;
  turn.onchange = role.onchange = reserve.onchange = updateChoice;
  start.onclick = () => {
    if (pending || !selected) return;
    cases.disabled = format.disabled = role.disabled = turn.disabled = reserve.disabled = start.disabled = true;
    if (online) sendAction({op:'start', ...selected});
    else receive({...selected, id:'solo', ...me, rev:0, watchers:[], inputs:[]});
  };
  async function prepare() {
    if (watch) {
      setup.hidden = true;
      find('h1').textContent = 'Joining the gallery…';
      sendAction({op:'watch',id:watch.id});
      return;
    }
    write('note', online
      ? 'Anyone in your firm can join and read all submitted answers until the argument ends. Drafts stay on this device. Use public case facts only.'
      : 'Practice on your own. The transcript clears when you leave the courtroom.');
    try {
      calendar = await mootCases();
      if (!dialog.open) return;
      cases.replaceChildren(...calendar.map(c => new Option(c.docket + ' · ' + c.title, c.docket)));
      cases.value = '25-246';
      format.disabled = false;
      await choose();
    } catch (e) { error(e.message); }
  }

  function draw(now) {
    if (!document.hidden && (!lastDraw || now-lastDraw >= 50)) {
      lastDraw = now;
      stage.render(now, {
        counsel:{pid:session.pid, name:session.name, look:look(session.pid)},
        watchers:session.watchers.map(w => ({...w, look:look(w.pid)})),
        me:me.pid, view, jid:hearing.step?.jid, panel:hearing.ids,
        walkIn:!watch && !session.rev, speaking:audio.speaking,
      });
    }
    frame = requestAnimationFrame(draw);
  }
  const views = dialog.querySelectorAll('[data-view-choice]');
  for (const button of views) button.onclick = () => {
    view = button.dataset.viewChoice;
    for (const other of views) other.setAttribute('aria-pressed',String(other === button));
  };

  function speaker(step) {
    if (!step.jid) return 'Counsel’s time';
    const member = papers.packet.panel.find(p => p.jid === step.jid);
    const name = (step.jid === 'scj-109' ? 'Chief Justice ' : 'Justice ') + member.surname;
    return step.recorded ? name : 'Robot ' + name;
  }
  function transcript(entries) {
    // Append just the new rows and let a reader stay scrolled back.
    const pinned = history.scrollHeight - history.scrollTop - history.clientHeight < 30;
    if (!entries.length) {
      history.textContent = watch ? 'Counsel is considering the question. Submitted answers will appear here.' : 'Your exchanges with the bench will appear here.';
      return;
    }
    if (!history.childElementCount) history.replaceChildren();
    for (const row of entries.slice(history.childElementCount)) {
      const text = document.createElement('article');
      const label = document.createElement('b');
      const reply = document.createElement('p');
      label.textContent = speaker(row) + (row.recorded ? ' · Transcript' : row.jid ? ' · Simulation' : '');
      reply.textContent = (watch ? session.name : 'You') + ' as ' + row.advocate + ' · ' + (row.passed ? 'Passed' : row.answer);
      text.append(label, row.question, reply);
      history.append(text);
    }
    if (pinned || !watch) history.scrollTop = history.scrollHeight;
  }
  function controls() {
    if (watch) return;
    const busy = !!pending;
    draft.readOnly = busy;
    get('submit').disabled = busy || !draft.value.trim();
    get('pass').disabled = busy || !!draft.value.trim();
    get('yield').disabled = busy;
    write('count',draft.value.length + ' / ' + MOOT_CHARS);
  }
  function advance({pass = false, yieldTime = false} = {}) {
    if (watch || pending || !hearing?.step) return;
    const answer = draft.value.trim().replace(/\s+/g,' ');
    if (!answer && !pass && !yieldTime) return;
    const input = {answer, pass:!answer, yieldTime};
    if (online) {
      sendAction({op:'submit', id:session.id, rev:session.rev, ...input});
      controls();
    } else receive({...session, rev:session.rev+1, inputs:[...session.inputs,input]});
  }
  get('pass').onclick = () => advance({pass:true});
  get('yield').onclick = () => advance({yieldTime:true});
  get('submit').onclick = () => advance();
  draft.oninput = controls;
  draft.onkeydown = event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      advance();
    }
  };

  function showTurn() {
    const {step,history:entries,clock:time} = hearing;
    const question = step?.recorded ? papers.record.turns[step.turn - 1] : null;
    const current = step || entries.at(-1);
    const caption = question ? question.clip ? 'Court audio' : 'Transcript · Synthetic reading'
      : step?.jid ? 'Simulation · Synthetic voice' : 'Simulation';
    write('speaker',step ? speaker(step) + ' · ' + caption : 'Simulation complete');
    write('question',step?.question || 'The case is submitted. Review the exchanges before leaving court.');
    const source = get('source');
    source.hidden = !step?.source;
    if (step?.source) {
      source.href = step.source;
      source.textContent = question ? 'Transcript · p. ' + question.page + ', line ' + question.line + ' ↗'
        : 'Case materials ↗';
      source.title = step.sourceTitle;
    }
    let phase = step ? (step.follow ? 'Follow-up' : question ? 'Transcript question' : window.Hearing.phases[step.phase]) : 'Complete';
    if (step && hearing.format === 'full') phase += step.phase === 'round' ? ' · +' + clock(time.extra) : ' · Est. ' + clock(time.remaining) + ' left';
    write('phase', phase + ' · ' + (step ? 'Turn ' + (entries.length+1) : entries.length + ' exchanges'));
    write('advocate', 'Playing ' + current.advocate + ' · ' + current.role);
    if (!watch) {
      find('.moot-compose').hidden = !step;
      get('yield').hidden = step?.phase !== 'open';
    }
    get('status').hidden = !!step && !watch;
    write('status', !step ? (watch ? 'The argument has ended. You can leave the gallery.' : 'End the session when everyone has finished reading.')
      : 'Watching live · Only counsel can answer. Your audio controls affect just your device.');
    draft.value = '';
    controls();
    transcript(entries);
    audio.question(hearing,question?.clip,papers.packet.panel.find(p => p.jid === step?.jid));
    if (!watch && step && get('end').hidden && !matchMedia('(pointer:coarse)').matches) draft.focus({preventScroll:true});
  }

  async function receive(next) {
    if (!dialog.open) return;
    if (session && (session.id !== next?.id || !next?.inputs)) return close('The live argument has ended.',true);
    if (!session && !next?.inputs) {
      if (watch && watch.id !== next?.id) return close('That argument has ended.',true);
      if (!watch && next) return close('The lectern is in use. Choose Watch live to join the gallery.',true);
      return;
    }
    if (session && next.rev < session.rev) return;
    const first = !session, changed = first || next.rev !== session.rev;
    session = next;
    if (first) {
      clearTimeout(acknowledgement);
      onJoin(next.watchers.find(w => w.pid === me.pid)?.seat);
      write('exit',watch ? 'Leave gallery' : online ? 'End live argument' : 'Leave court');
    }
    write('audience', online ? next.watchers.length + ' watching' : 'Solo practice');
    get('audience').title = next.watchers.map(w => w.name).join(', ');
    if (!changed && hearing) return;
    try {
      const loaded = papers || await mootPacket(next.docket, next.format === 'branch');
      if (!dialog.open || session !== next) return;
      papers = loaded;
      hearing = runMoot(papers,next);
      if (next.rev >= MOOT_INPUTS) hearing.step = null;
      error('');
      if (!stage) {
        setup.hidden = true;
        dialog.classList.add('moot-playing');
        floor.hidden = false;
        if (watch) find('.moot-compose').remove();
        find('h1').textContent = papers.packet.title;
        write('kicker','Supreme Court of Mars · ' + next.docket + (online ? ' · Live' : ' · Practice'));
        write('counsel', (watch ? next.name : 'You') + ' at the lectern');
        write('context',papers.packet.question);
        find('details').open = !next.rev && matchMedia('(min-width:861px)').matches;
        if (!watch) write('help', (online ? 'The gallery sees submitted answers only.' : 'Only you can see this transcript.') + ' Ctrl / ⌘ + Enter to submit.');
        dialog.scrollTop = 0;
        stage = mootStage(canvas);
        frame = requestAnimationFrame(draw);
      }
      if (next.rev === 1) find('details').open = false;
      showTurn();
    } catch (e) { close(e.message); }
  }
  queueMicrotask(prepare);
  return {close, receive, error};
}
