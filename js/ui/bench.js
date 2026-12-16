import { Actor } from '../entities/actor.js';
import { CAMPUS } from '../data/campus.js';
import { COURT_LABELS } from '../data/mars-court.js';

// The portrait and the row of chairs use the live actors' artwork without
// disturbing their current walk, seating or conversation.
export function paintAvatar(canvas, look, seated, scale = 10) {
  const height = seated ? 48 : 92;
  canvas.width = 40 * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const portrait = new Actor(0, 0, look);
  if (seated) portrait.activity = 'sitting';
  portrait.draw(ctx, 20, seated ? 94 : 86, 0);
}

export function showBench(openPanel, court, initial, greet, portraits = false) {
  let selected = initial;
  const body = openPanel('Supreme Court of Mars');
  body.closest('#panel-inner').classList.add('campus-panel');
  body.innerHTML = `
    <section class="bench-view">
      <div class="bench-profile">
        <canvas aria-hidden="true"></canvas>
        <div aria-live="polite" aria-atomic="true">
          <small></small>
          <h2></h2>
          <p></p>
          <blockquote hidden></blockquote>
        </div>
      </div>
      <div class="bench-seats bench-portraits" role="group" aria-label="Choose a justice, from left to right as you face the bench"></div>
      <footer>
        <span></span>
        <button type="button" class="bench-switch"></button>
        <button type="button" class="bench-greet"></button>
      </footer>
    </section>`;
  const profile = body.querySelector('.bench-profile');
  const greeting = profile.querySelector('blockquote');
  const row = body.querySelector('.bench-seats');
  const hello = body.querySelector('.bench-greet');
  const toggle = body.querySelector('.bench-switch');
  const statusLine = body.querySelector('footer span');
  const buttons = court.members.map(({ def }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const avatar = document.createElement('canvas');
    avatar.setAttribute('aria-hidden', 'true');
    const plate = document.createElement('span');
    button.setAttribute('aria-label', def.role + ' ' + def.fullName);
    paintAvatar(avatar, def.look, true);
    plate.textContent = def.surname;
    button.append(avatar, plate);
    row.append(button);
    button.onclick = () => select(i);
    button.onkeydown = event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      select((i + step + buttons.length) % buttons.length);
    };
    return button;
  });

  let lastStatus;
  function refresh() {
    const member = court.members[selected];
    const available = court.canTalk(member);
    const status = COURT_LABELS[court.phase];
    const key = status + member.place + member.destination;
    if (key === lastStatus) return;
    lastStatus = key;
    const visiting = member.place==='chambers' && court.phase==='recess';
    const location = visiting ? CAMPUS[member.destination]?.[1]||'In Judge’s Chambers' : available ? 'On the courtroom floor' : member.place === 'seat' ? 'At the bench' : 'Taking the aisle';
    profile.querySelector('p').textContent = 'Seat ' + (selected + 1) + ' · ' +
      (portraits ? 'On the Court since ' + member.def.since : location);
    hello.disabled = !available && !visiting;
    hello.textContent = visiting ? (member.destination==='supreme_chambers'?'Visit in chambers':'Show entrance') : available ? 'Talk to ' + member.def.surname
      : court.phase === 'recess' ? 'Leaving bench…' : status;
    statusLine.textContent = status + ' · ' + (court.phase === 'recess'
      ? 'Fictional robot dialogue' : 'Conversations resume at recess');
  }
  function select(i) {
    selected = i;
    lastStatus = null;
    const { def } = court.members[i];
    paintAvatar(profile.querySelector('canvas'), def.look, false);
    profile.querySelector('small').textContent = def.role;
    profile.querySelector('h2').textContent = def.fullName;
    greeting.hidden = !portraits;
    greeting.textContent = portraits ? def.greeting : '';
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)));
    buttons[i].focus({ preventScroll: true });
    refresh();
  }

  function render() {
    body.closest('#panel-inner').querySelector('#panel-title').textContent = portraits
      ? 'Supreme Court of the United States' : 'Supreme Court of Mars';
    toggle.textContent = portraits ? 'Meet the justices' : 'U.S. bench';
    select(selected);
  }
  hello.onclick = () => greet(selected);
  toggle.onclick = () => { portraits = !portraits; render(); };

  body.scrollTop = 0;
  render();
  return refresh;
}
