import { audioScene, musicPaused } from '../audio/music.js';
import { MUSIC_DEVICES, PLAYABLE_TRACKS, TRACKS, hasDevice } from '../data/soundtrack.js';
import { HEADPHONES } from '../data/upgrades.js';
import { state } from '../state.js';
import { prefs } from '../prefs.js';

export function headphoneSettings(row, open) {
  const owned = hasDevice(state.upgrades, 'headphones');
  const track = TRACKS[state.listening.headphones];
  const note = !owned ? `Buy a pair at the Shipping Depot for ${HEADPHONES.cost} gold.`
    : audioScene().headphonesPaused ? `Paused in court · ${track.title}`
    : track ? track.title : 'Off · Choose a track to listen as you travel.';
  row.innerHTML = `<div class="grow"><h4>Headphones</h4><p>${note}</p></div>`;
  if (owned) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Controls';
    button.setAttribute('aria-label', 'Headphone controls');
    button.onclick = open;
    row.append(button);
  }
}

export function showMusicDevice(device, openPanel, settings, select) {
  const info = MUSIC_DEVICES[device];
  if (!info || !hasDevice(state.upgrades, device) || (info.zone && info.zone !== state.zone)) return;
  const personal = device === 'headphones', free = device === 'jukebox';
  const body = openPanel(info.name);
  const deck = document.createElement('section');
  deck.className = 'record-player';
  deck.dataset.device = device;
  const side = personal ? 'Private listening' : free ? 'Free play' : 'Room speakers';
  const caption = personal ? 'Choose a track to put on your headphones. Music pauses in court.'
    : device === 'apartment_speakers' ? 'Guests hear this selection in your home.'
    : 'Your choice stays here and only changes what you hear.';
  deck.innerHTML = `
    <header><div class="record-disc" aria-hidden="true"></div>
      <div><small>${side}</small><h3>${free ? 'Shannon’s' : personal ? 'On the go' : 'High fidelity'}</h3></div>
      <div class="record-grille" aria-hidden="true"></div>
    </header>
    <div class="record-display" role="status" aria-live="polite"></div>
    <div class="record-keys" role="group" aria-label="Track selection"></div>
    <footer><p>${caption}</p><button type="button" class="record-return"></button></footer>`;
  body.append(deck);
  const keys = deck.querySelector('.record-keys');
  const status = deck.querySelector('.record-display');
  const back = deck.querySelector('.record-return');
  const off = personal ? 'Take off headphones' : free ? 'Stop jukebox' : 'Switch off';
  for (const [i, id] of [...PLAYABLE_TRACKS, 'off'].entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.track = id;
    const code = String.fromCharCode(65 + Math.floor(i / 2)) + (i % 2 + 1);
    const track = TRACKS[id];
    button.innerHTML = `<span aria-hidden="true">${track ? code : '■'}</span>
      <span><b>${track?.title || off}</b><small>${track?.style || (personal ? 'Return to room audio' : 'Silence the music')}</small></span>`;
    button.onclick = () => choose(device, id);
    keys.append(button);
  }
  function refresh() {
    const { court, headphonesPaused, source } = audioScene();
    const id = state.listening[device];
    const title = TRACKS[id]?.title || 'Off';
    const override = !personal && source === 'headphones';
    const message = personal && court ? (headphonesPaused ? 'Please take off your headphones · Paused in court' : 'Headphones stay off in court')
      : override ? 'Headphones on · Selected' : (prefs.muted || !prefs.music) ? 'Music muted · Selected'
      : musicPaused() ? 'Paused' : id === 'off' ? side : 'Now playing';
    status.textContent = message + '  /  ' + title;
    for (const button of keys.children) {
      button.setAttribute('aria-pressed', String(button.dataset.track === id));
      button.disabled = personal && court && button.dataset.track !== 'off';
    }
    back.hidden = !personal && !override;
    back.textContent = personal ? 'Settings' : 'Take off headphones';
    back.onclick = personal ? settings : () => choose('headphones', 'off');
  }
  async function choose(target, id) {
    if (deck.hasAttribute('aria-busy') || state.listening[target] === id) return;
    deck.setAttribute('aria-busy', 'true');
    try {
      await select(target, id);
      refresh();
    } catch (error) {
      refresh();
      status.textContent = error.message;
    } finally {
      deck.removeAttribute('aria-busy');
    }
  }
  refresh();
  keys.querySelector('[aria-pressed="true"]:enabled')?.focus({preventScroll:true});
}
