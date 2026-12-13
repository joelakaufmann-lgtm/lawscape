import { Actor } from '../entities/actor.js';
import { US_BENCH, BENCH_GREETINGS } from '../data/court.js';
import { COURT_LABELS } from '../data/mars-court.js';

// Paint the U.S. bench as a still group portrait. The large portrait shows
// the entire robe, while each nameplate sits just below the chair arms.
function paintAvatar(canvas, look, fullLength) {
  const seated = !fullLength && !!look.robotJustice;
  const height = fullLength ? 92 : seated ? 48 : 40;
  canvas.width = 400;
  canvas.height = height * 10;
  const ctx = canvas.getContext('2d');
  ctx.scale(10, 10);
  const portrait = new Actor(0, 0, look);
  if (seated) portrait.activity = 'sitting';
  portrait.draw(ctx, 20, seated ? 94 : 86, 0);
}

export function showBench(openPanel, court, initial, greet, askHolmes, portraits = false) {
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
      <div class="bench-seats" role="group" aria-label="Choose a justice, from left to right as you face the bench"></div>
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
  const seats = court.bench.seats;
  const buttons = seats.map((_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    const avatar = document.createElement('canvas');
    avatar.setAttribute('aria-hidden', 'true');
    const plate = document.createElement('span');
    button.append(avatar, plate);
    row.append(button);
    button.onclick = () => select(i);
    button.onkeydown = event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      select((i + step + seats.length) % seats.length);
    };
    return button;
  });

  let lastStatus;
  function refresh() {
    if (portraits) return;
    const member = court.members[selected];
    const available = court.canTalk(member);
    const status = COURT_LABELS[court.phase];
    const key = status + member.place + selected;
    if (key === lastStatus) return;
    lastStatus = key;
    profile.querySelector('p').textContent = available ? 'On the courtroom floor · Seat ' + (selected + 1)
      : (member.place === 'seat' ? 'At the bench' : 'Taking the aisle') + ' · ' + status;
    hello.disabled = !available;
    hello.textContent = available ? 'Talk to ' + member.def.surname
      : court.phase === 'recess' ? 'Leaving bench…' : status;
    body.querySelector('footer span').textContent = status + ' · Conversations during recess';
  }
  function select(i) {
    selected = i;
    lastStatus = null;
    const justice = (portraits ? US_BENCH : seats)[i];
    greeting.hidden = true;
    paintAvatar(profile.querySelector('canvas'), justice.look, true);
    profile.querySelector('small').textContent = justice.role;
    profile.querySelector('h2').textContent = portraits ? justice.name : justice.surname;
    if (portraits) {
      profile.querySelector('p').textContent = 'Seat ' + (i+1) + ' · On the Court since ' + justice.since;
      hello.disabled = false;
      hello.textContent = 'Say hello';
      hello.onclick = () => {
        greeting.textContent = BENCH_GREETINGS[justice.surname];
        greeting.hidden = false;
      };
    } else {
      hello.onclick = () => greet(i);
      refresh();
    }
    buttons.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)));
    buttons[i].focus({ preventScroll: true });
  }

  function render() {
    body.closest('#panel-inner').querySelector('#panel-title').textContent = portraits
      ? 'Supreme Court of the United States' : 'Supreme Court of Mars';
    toggle.textContent = portraits ? 'Mars bench' : 'U.S. bench';
    row.classList.toggle('bench-portraits', portraits);
    body.querySelector('footer span').textContent = 'U.S. bench · December 2026 · Fictional greetings';
    (portraits ? US_BENCH : seats).forEach(({ name, look, role, surname }, i) => {
      const button = buttons[i];
      button.setAttribute('aria-label', portraits ? role + ' ' + name : name);
      paintAvatar(button.querySelector('canvas'), look, false);
      button.querySelector('span').textContent = surname;
    });
    select(selected);
  }
  toggle.onclick = () => { portraits = !portraits; render(); };

  if (askHolmes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Ask Holmes';
    button.onclick = askHolmes;
    body.querySelector('footer').append(button);
  }
  body.scrollTop = 0;
  render();
  return refresh;
}
