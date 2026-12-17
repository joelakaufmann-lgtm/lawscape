import { mandates, debateLine, lastStep, voteStep, countVotes } from '../data/agent-debate.js';
import { DISTRICT_VISITORS } from '../data/mars-court.js';
import { justiceReader, voiceHint } from '../audio/justice.js';
import { drawDebateBench } from './debate-bench.js';
import { mountWaterReplay } from './water-replay.js';
import { waterMandates } from '../data/water-replay.js';

export function openDebate(body, client, onClose) {
  body.innerHTML = `
    <section class="justice-chat agent-debate" aria-label="How much authority should an AI agent have?">
      <header>
        <span>AI delegation · Fictional robot debate</span>
        <button type="button" class="ad-replay" aria-haspopup="dialog">Practice an offer</button>
        <button type="button" class="ad-close">Leave</button>
      </header>
      <canvas width="2000" height="600" aria-hidden="true"></canvas>
      <div class="ad-turn" aria-live="polite"><strong></strong><p></p></div>
      <div class="ad-ballot" role="group" aria-label="Choose the AI agent’s authority" hidden></div>
      <div class="ad-note" role="status"></div>
      <div class="ad-status" role="status"></div>
      <footer>
        <span class="ad-room">Joining chambers…</span>
        <button type="button" class="ad-audio" hidden title="Use your browser’s synthetic voices. Your browser may process speech online.">▶ Listen</button>
        <button type="button" class="ad-next" hidden>Next</button>
      </footer>
    </section>`;
  body.scrollTop = 0;
  const $ = selector => body.querySelector(selector);
  const ballot = $('.ad-ballot'), audio = $('.ad-audio'), next = $('.ad-next');
  const bench = $('canvas'), note = $('.ad-note'), statusLine = $('.ad-status'), reader = justiceReader();
  let current, listening = false, timer, closed = false;
  $('.ad-close').onclick = onClose;

  // The original panel keeps receiving room updates while this player explores.
  // No session, ballot or room client passes to the private replay.
  let replay;
  $('.ad-replay').onclick = () => {
    if (replay || closed) return;
    stop();
    const dialog = document.createElement('dialog');
    dialog.className = 'wr-dialog';
    dialog.setAttribute('aria-label', $('.ad-replay').textContent);
    dialog.onkeydown = event => event.stopPropagation();
    const mandate = waterMandates[current?.result?.branch];
    const view = mountWaterReplay(dialog, () => replay.close(), { mandate });
    replay = {
      close() {
        dialog.close();
        view.close();
        dialog.remove();
        replay = null;
        if (!closed) $('.ad-replay')?.focus({ preventScroll: true });
      },
    };
    dialog.oncancel = event => { event.preventDefault(); replay.close(); };
    document.body.append(dialog);
    dialog.showModal();
  };

  function action(op, choice) {
    if (closed) return;
    if (client) {
      if (!client.send('debate', { op, step: current?.step, choice })) {
        stop();
        statusLine.textContent = 'Reconnect to the firm and open the debate again.';
      }
      return;
    }
    if (op === 'join') return receive({ host: true, size: 1, step: 0, vote: null, voted: 0 });
    if (op === 'vote') return receive({ ...current, vote: choice, voted: 1 });
    const result = current.step === voteStep ? countVotes([current.vote]) : current.result;
    if (current.step === lastStep) return action('join');
    receive({ ...current, result, step: current.step + 1 });
  }

  function stop() {
    clearTimeout(timer);
    reader.stop();
    listening = false;
    audio.textContent = '▶ Listen';
  }
  function readTurn() {
    const { step, result } = current;
    const line = debateLine(step, result?.branch);
    if (!line) return;
    statusLine.textContent = '';
    listening = true;
    audio.textContent = '■ Stop';
    function ended(status) {
      if (status === 'ended' && step < lastStep) {
        // Only the host paces the room. A vote always waits for a human.
        if (current.host) timer = setTimeout(() => action('next'), 620);
        return;
      }
      stop();
      if (status === 'error') statusLine.textContent = 'Voice unavailable. You can still follow the text.';
    }
    if (!reader.play(line.justiceId, line.text, ended)) {
      stop();
      statusLine.textContent = voiceHint() || 'Voice unavailable. You can still follow the text.';
    }
  }

  audio.onclick = () => {
    if (listening) stop();
    else readTurn();
  };
  next.onclick = () => {
    clearTimeout(timer);
    if (current.step === lastStep) stop();
    action('next');
  };
  for (const [i, { label, detail }] of mandates.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    const title = document.createElement('b');
    title.textContent = label;
    button.append(title, detail);
    button.onclick = () => action('vote', i);
    ballot.append(button);
  }

  function receive(msg) {
    if (closed) return;
    if (msg.error) { stop(); statusLine.textContent = msg.error; return; }
    const { step, result, host, size, voted, vote } = msg;
    const changed = current?.step !== step;
    const poll = step === voteStep;
    // Becoming the host should never turn local playback into autoplay for the room.
    if (host && current && !current.host) {
      stop();
      statusLine.textContent = 'You now control the debate.';
    }
    current = msg;
    $('.ad-replay').textContent = result ? 'Replay the offer' : 'Practice an offer';
    const room = client ? size + (size === 1 ? ' player' : ' players') +
      (host ? ' · You host' : ' · Host: ' + msg.hostName) : 'Solo';
    $('.ad-room').textContent = room + (poll ? ' · ' + voted + '/' + size + ' voted' :
      ' · ' + (step + (step < voteStep ? 1 : 0)) + ' of ' + lastStep);
    next.hidden = !host;
    next.disabled = poll && !voted;
    next.textContent = poll ? 'Reveal vote' : step === lastStep ? 'Restart' : 'Next →';
    if (poll) {
      [...ballot.children].forEach((b, i) => b.setAttribute('aria-pressed', String(vote === i)));
      note.textContent = host ? 'Reveal when ready. Only votes cast count.' : 'The host will reveal the tally.';
    }
    // Presence updates and other players’ votes never interrupt narration.
    if (!changed) return;
    clearTimeout(timer);
    reader.stop();
    statusLine.textContent = '';
    if (!poll) note.textContent = '';
    ballot.hidden = !poll;
    audio.hidden = poll;
    if (poll) {
      stop();
      drawDebateBench(bench, null);
      $('strong').textContent = 'Where would you draw the line?';
      $('.ad-turn p').textContent = 'What may the agent do while the lawyer is out of reach?';
      return;
    }
    const line = debateLine(step, result?.branch);
    const def = DISTRICT_VISITORS.find(j => j.justiceId === line.justiceId);
    $('strong').textContent = def.name;
    $('.ad-turn p').textContent = line.text;
    drawDebateBench(bench, line.justiceId);
    if (result) {
      const outcome = mandates[result.branch]?.label || 'Split vote';
      note.textContent = outcome + '  ·  ' + mandates.map((m,i) => m.label + ' ' + result.counts[i]).join('  /  ');
    }
    if (listening) readTurn();
  }

  const pause = () => { if (document.hidden) stop(); };
  document.addEventListener('visibilitychange', pause);
  action('join');
  return {
    receive,
    refresh() {},
    reconnecting() {
      stop();
      current = null;
      $('.ad-replay').textContent = 'Practice an offer';
      audio.hidden = next.hidden = ballot.hidden = true;
      note.textContent = statusLine.textContent = '';
      $('.ad-room').textContent = 'Reconnecting to chambers…';
    },
    resume() {
      // The server owns the turn and host assignment. Never resubmit a
      // disconnected player's ballot or restart their narration.
      if (!current) action('join');
    },
    close() {
      closed = true;
      replay?.close();
      stop();
      document.removeEventListener('visibilitychange', pause);
      client?.send('debate', { op: 'leave' });
      $('.agent-debate')?.remove();
    },
  };
}
