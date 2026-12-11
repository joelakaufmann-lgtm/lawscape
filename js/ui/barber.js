import { HAIRCUT_PRICE, HAIR_STYLES, HAIR_COLORS, normalizeAppearance } from '../data/appearance.js';
import { mountAppearanceEditor } from './appearance.js';

export function mountBarber(body, { playerState, purchase, close }) {
  const draft = normalizeAppearance(playerState);
  let pending = false;
  body.innerHTML = `<section class="barber-shop"><div id="barber-mirror"></div>
    <footer class="barber-register"><div><strong id="barber-balance"></strong>
    <p role="status" id="barber-status"></p></div><div class="barber-buttons">
    <button type="button" id="barber-confirm">Get haircut · ${HAIRCUT_PRICE} gold</button>
    <button type="button" id="barber-cancel">Cancel</button></div></footer></section>`;
  const balance = body.querySelector('#barber-balance');
  const status = body.querySelector('#barber-status');
  const confirm = body.querySelector('#barber-confirm');
  const cancel = body.querySelector('#barber-cancel');
  const mirror = body.querySelector('#barber-mirror');
  function refresh(message = '') {
    const gold = playerState.gold;
    const changed = draft.hair !== playerState.hair || draft.hairStyle !== playerState.hairStyle;
    const needed = HAIRCUT_PRICE - gold;
    confirm.disabled = pending || !changed || needed > 0;
    mirror.inert = pending;
    cancel.disabled = pending;
    balance.textContent = `Wallet · ${gold} gold`;
    if (message) status.textContent = message;
    else if (needed > 0) status.textContent = `You need ${needed} more gold. Try any look in the mirror.`;
    else if (changed) status.textContent = `After your haircut · ${gold - HAIRCUT_PRICE} gold`;
    else status.textContent = 'Choose a new cut or color.';
  }
  mountAppearanceEditor(mirror, {
    prefix: 'barber', mode: 'barber', read: () => draft,
    // Lift the wig for the mirror while preserving its equipped state.
    equipped: () => playerState.apprenticeship.equipped.filter((id) => id !== 'wig-powdered'),
    onChange: (key, value) => { draft[key] = value; refresh(); },
  });
  confirm.onclick = async () => {
    if (confirm.disabled) return;
    pending = true;
    refresh('Finishing your haircut…');
    try {
      await purchase(draft.hairStyle, draft.hair);
      pending = false;
      refresh(`${HAIR_COLORS[playerState.hair]} · ${HAIR_STYLES[playerState.hairStyle]}. Your haircut is saved.`);
      cancel.textContent = 'Stand up';
    } catch (error) {
      pending = false;
      refresh(error.message);
    }
  };
  cancel.onclick = close;
  refresh();
  mirror.querySelector('select')?.focus();
}
