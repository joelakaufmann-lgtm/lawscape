import { CLOTHING, TAILOR_PRICE, normalizeAppearance } from '../data/appearance.js';
import { COSMETICS } from '../data/apprenticeship.js';
import { mountAppearanceEditor } from './appearance.js';

export function mountTailor(body, state, purchase, close) {
  const draft = normalizeAppearance(state);
  const hidden = COSMETICS.filter(item => item.look?.formal || item.look?.tie).map(item => item.id);
  let pending = false;
  body.innerHTML = `<section class="barber-shop"><div id="fitting-mirror"></div>
    <footer class="barber-register"><div><strong></strong><p role="status"></p></div>
    <div class="barber-buttons"><button id="tailor-confirm">Fit suit · ${TAILOR_PRICE} gold</button>
    <button id="tailor-close">Cancel</button></div></footer></section>`;
  const mirror = body.querySelector('#fitting-mirror');
  const buy = body.querySelector('#tailor-confirm'), cancel = body.querySelector('#tailor-close');
  function update(message) {
    const changed = CLOTHING.some(key => draft[key] !== state[key]);
    const owned = state.outfits.some(o=>CLOTHING.every(k=>o[k]===draft[k]));
    const due = (owned ? 0 : TAILOR_PRICE) - state.gold;
    buy.textContent = owned ? 'Wear owned suit · Free' : 'Fit suit · '+TAILOR_PRICE+' gold';
    buy.disabled = pending || !changed || due > 0;
    mirror.inert = pending;
    cancel.disabled = pending;
    body.querySelector('.barber-register strong').textContent = `Wallet · ${state.gold} gold`;
    body.querySelector('.barber-register [role=status]').textContent = message || (due > 0 ? `You need ${due} more gold. Try on any suit for free.`
      : changed ? `After fitting · ${-due} gold` : 'Choose a new style or color.');
  }
  mountAppearanceEditor(mirror, {
    prefix:'tailor', mode:'tailor', read:()=>draft,
    equipped:()=>state.apprenticeship.equipped.filter(id => !hidden.includes(id)),
    onChange(key,value){ draft[key]=value; update(); },
  });
  buy.onclick = async () => {
    if (buy.disabled) return;
    pending = true;
    update('Finishing the hem…');
    try {
      await purchase(Object.fromEntries(CLOTHING.map(key => [key,draft[key]])));
      pending = false;
      cancel.textContent = 'Done';
      update('Fitted and saved. You’re wearing your new suit.');
    } catch (error) {
      pending = false;
      update(error.message);
    }
  };
  cancel.onclick = close;
  update();
}
