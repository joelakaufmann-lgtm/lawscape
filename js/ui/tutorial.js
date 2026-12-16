// The tutorial follows the local attorney's actual room. It never advances a
// save, moves a second player or sends a message to the firm.
import { entrance } from './route.js';

const doorSteps = {
  apartment: ['Leave your apartment', 'Tap the arrow to walk out. Tap the floor or use WASD to move.'],
  hallway: ['Take the lift', 'Tap the arrow on the lift, then choose Lobby.'],
  lobby: ['Step outside', 'Tap the arrow or press E beside the exit to reach the street.'],
};

export function tutorialStep(room, online) {
  const step = doorSteps[room.id];
  if (step && !room.mansion) {
    const route = entrance(room, 'street');
    if (route) return { title: step[0], hint: step[1], route };
  }
  return {
    title: 'Where to next?',
    hint: online
      ? 'Find your team under Who’s in. Press Enter for room chat.'
      : 'Follow a route below or open Travel to explore the dome.',
  };
}

// Match the inbox's per-run storage, keeping online guidance off the server.
export function tutorialProgress(storage) {
  let key, active = false;
  function set(value) {
    active = value;
    try { (storage || localStorage).setItem(key, value ? 'on' : 'off'); }
    catch { /* Still playable with storage disabled. */ }
    return value;
  }
  return {
    get active() { return active; },
    begin({runId, visited}, replay = false) {
      const next = 'lawscape_tutorial_v1/' + runId;
      if (key === next && !replay) return active;
      key = next;
      if (replay) return set(true);
      let saved;
      try { saved = (storage || localStorage).getItem(key); } catch {}
      active = saved === 'on';
      if (!saved && visited.length === 1 && visited[0] === 'apartment') return set(true);
      return active;
    },
    finish() { if (active) set(false); },
  };
}

export function createTutorial({walk, guide, garden}) {
  const progress = tutorialProgress();
  const hud = document.getElementById('hud');
  const card = document.createElement('aside');
  card.id = 'tutorial';
  card.setAttribute('aria-label', 'Tutorial');
  card.innerHTML = `<button type="button" id="skip-tutorial">Skip</button>
    <div role="status" aria-atomic="true">
      <small></small><strong></strong><p></p>
    </div>
    <div class="tutorial-routes">
      <button type="button" data-destination="judges_chambers" data-action="debate">AI debate</button>
      <button type="button" data-destination="conference_room" data-action="deposition">Deposition</button>
      <button type="button" data-destination="garden" title="Walk to the kitchen garden">Garden</button>
    </div>`;
  const skip = card.querySelector('#skip-tutorial');
  const arrow = document.createElement('button');
  arrow.id = 'tutorial-arrow';
  arrow.type = 'button';
  arrow.innerHTML = `<svg viewBox="0 0 36 40" aria-hidden="true">
    <path d="M12 3h12v16h9L18 37 3 19h9Z" fill="#ffda77" stroke="#281b10" stroke-width="3" stroke-linejoin="round"/>
    <path d="M15 6h6v16h6l-9 11-9-11h6Z" fill="#fff6cd"/>
  </svg>`;
  card.hidden = arrow.hidden = true;
  hud.append(card, arrow);
  let room, step, online, choice;

  function hide() { if (!card.hidden) card.hidden = arrow.hidden = true; }
  function finish() {
    progress.finish();
    hide();
  }
  skip.onclick = finish;
  for (const button of card.querySelectorAll('[data-destination]')) {
    button.onclick = () => {
      finish();
      if (button.dataset.destination === 'garden') return garden();
      choice = button.dataset;
      guide(choice.destination);
    };
  }
  arrow.onclick = () => { if (!arrow.hidden) walk(step.route); };

  function show(current) {
    room = current;
    step = tutorialStep(room, online);
    arrow.hidden = !step.route;
    const index = Object.keys(doorSteps).indexOf(room.id);
    card.dataset.stage = step.route ? room.id : 'choose';
    card.querySelector('small').textContent = 'Tutorial · ' + (step.route ? index + 1 : 4) + ' / 4';
    card.querySelector('strong').textContent = step.title;
    card.querySelector('p').textContent = step.hint;
    card.querySelector('.tutorial-routes').hidden = !!step.route;
    card.querySelector('[data-destination=garden]').hidden = room.id !== 'street';
    skip.textContent = step.route ? 'Skip' : 'Done';
    skip.setAttribute('aria-label', step.route ? 'Skip tutorial' : 'Done with tutorial');
    arrow.setAttribute('aria-label', step.title);
  }

  return {
    get active() { return progress.active; },
    begin(state, connected, replay = false) {
      room = null;
      choice = null;
      hud.querySelector('.tutorial-station')?.classList.remove('tutorial-station');
      online = connected;
      hide();
      progress.begin(state, replay);
    },
    // A route ends in a room, not at a particular button. Point out the
    // chosen activity there without starting a shared session on arrival.
    routeChanged(goal, here) {
      if (!choice) return;
      if (choice.destination === goal && goal !== here) return;
      const button = goal === choice.destination && document.querySelector('#station-tools [data-station="' + choice.action + '"]');
      if (button) {
        button.classList.add('tutorial-station');
        button.addEventListener('click', () => button.classList.remove('tutorial-station'), { once: true });
      }
      choice = null;
    },
    hide, finish,
    draw(current, renderer) {
      if (current !== room) {
        // Following a different destination is a choice to explore.
        if (room && !doorSteps[current.id] && current.id !== 'street') return finish();
        show(current);
      }
      if (card.hidden) {
        card.hidden = false;
        arrow.hidden = !step.route;
      }
      if (!step.route) return;
      const {target,lift} = step.route;
      const at = renderer.worldToScreen(target.x, target.y);
      // The lift is a tall fixture. Point at the doors above its floor tile.
      const x = at.x - (lift ? 12 * renderer.viewScale : 0);
      const y = at.y - (lift ? 38 * renderer.viewScale : 0) - 29;
      const a = Math.min(innerWidth - 24, Math.max(24, x));
      const top = innerWidth <= 730 ? 150 : innerWidth <= 1080 ? 106 : 76;
      const b = Math.min(innerHeight - 64, Math.max(top, y));
      const angle = a === x && b === y ? 0 : Math.atan2(y + 29 - b, x - a) - Math.PI / 2;
      arrow.style.transform = 'translate(' + Math.round(a - 22) + 'px,' + Math.round(b - 22) + 'px) rotate(' + angle + 'rad)';
    },
  };
}
