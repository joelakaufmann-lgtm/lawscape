import { state } from '../state.js';
import { PAINTINGS, PAINTING_PRICE, POSITIONS, painting, hangPainting, nextPaintingSlot } from '../data/paintings.js';

// The Depot uses the same frames as the apartment. Only the server's room
// snapshot and sale notices can change the online catalog's stock.
export function showPaintings(openPanel, { shop, online, act, purchased, back, toast }) {
  const body = openPanel(shop ? 'Shipping Depot · Paintings' : 'The Tudor · Paintings');
  body.closest('#panel-inner').classList.add('campus-panel');
  const root = document.createElement('section');
  root.className = 'tudor-art';
  body.append(root);
  const owns = work => state.upgrades.includes(work.id);
  const picture = work => '<img loading="lazy" alt="" src="assets/mars/paintings/' + work.slug + '.webp">';
  const caption = work => work.artist + ' · ' + work.year;
  let pending = null, scroll = 0, target = -1;
  const add = (parent, tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  };
  const button = (parent, cls, label, click) => {
    const el = add(parent, 'button', cls, label);
    el.type = 'button';
    el.onclick = click;
    return el;
  };
  const destination = () => {
    const slot = nextPaintingSlot(state.paintingSlots);
    return slot < 0 ? 'Wall full. Your next purchase goes into storage.' :
      'Your next purchase hangs in the ' + POSITIONS[slot].toLowerCase() + ' position.';
  };

  function refresh() {
    if (!root.isConnected) return;
    const stock = root.querySelector('.art-stock');
    if (stock) {
      const available = PAINTINGS.filter(work => !owns(work) && !online?.room.soldPaintings.has(work.id)).length;
      stock.textContent = state.gold.toLocaleString() + ' gold · ' + available + ' available';
      root.querySelector('.art-destination').textContent = available ? destination() : 'No paintings left for sale.';
    }
    for (const btn of root.querySelectorAll('[data-buy-art]')) {
      const work = painting(btn.dataset.buyArt);
      const sold = online?.room.soldPaintings.has(work.id);
      const onWall = state.paintingSlots.indexOf(work.id);
      const label = pending === work.id ? 'Purchasing…' :
        onWall >= 0 ? 'On wall · ' + POSITIONS[onWall] : owns(work) ? 'Owned' :
        sold ? 'Sold out' : 'Buy · ' + work.cost + ' gold';
      btn.textContent = label;
      btn.setAttribute('aria-label', label + ' · ' + work.name);
      btn.disabled = !!pending || owns(work) || !!sold || state.gold < work.cost;
      btn.classList.toggle('art-owned', owns(work));
      btn.classList.toggle('art-sold', !!sold && !owns(work));
    }
  }

  function offer(parent, work) {
    const btn = button(parent, 'art-buy', '', async () => {
      if (pending) return;
      pending = work.id;
      refresh();
      try {
        const { result } = await act({ type: 'buy_upgrade', id: work.id });
        purchased(work, result);
      } catch { /* act shows the account's message */ }
      finally { pending = null; refresh(); }
    });
    btn.dataset.buyArt = work.id;
  }

  async function arrange(id, index) {
    if (pending) return;
    pending = 'arrange';
    const slots = hangPainting(state.paintingSlots, id, index);
    root.setAttribute('aria-busy', 'true');
    try {
      await act({ type: 'arrange_paintings', slots });
      target = -1;
      if (root.isConnected) {
        list();
        root.querySelectorAll('.art-slot')[index].focus({ preventScroll: true });
        toast(id ? painting(id).name + ' · ' + POSITIONS[index] : 'Returned to storage.');
      }
    } catch { /* Keep the old display on rejection. */ }
    finally { pending = null; root.removeAttribute('aria-busy'); }
  }

  function inspect(work) {
    if (pending) return;
    if (target !== -1) return arrange(work.id, target);
    scroll = body.scrollTop;
    root.replaceChildren();
    const header = add(root, 'div', 'art-bar');
    const exit = button(header, 'art-back', shop ? '‹ All paintings' : '‹ My collection', () => {
      list();
      body.scrollTop = scroll;
      root.querySelector('[data-work="' + work.id + '"]')?.focus({ preventScroll: true });
    });
    if (shop) add(header, 'b', 'art-stock');
    const detail = add(root, 'article', 'art-detail');
    const hero = add(detail, 'div', 'art-hero');
    hero.innerHTML = picture(work);
    hero.firstChild.alt = work.name;
    const info = add(detail, 'div', 'art-info');
    add(info, 'small', '', work.medium || 'Painting');
    add(info, 'h2', '', work.name);
    add(info, 'p', 'art-credit', caption(work));
    add(info, 'p', '', work.desc);
    if (shop) {
      add(info, 'p', 'art-destination');
      offer(info, work);
      refresh();
    } else {
      const slot = state.paintingSlots.indexOf(work.id);
      add(info, 'h3', '', slot < 0 ? 'Hang on the wall' : 'On wall · ' + POSITIONS[slot]);
      POSITIONS.forEach((position, index) => {
        if (index === slot) return;
        const other = painting(state.paintingSlots[index]);
        const label = !other ? 'Empty' : (slot < 0 ? 'Replace ' : 'Swap with ') + other.name;
        const choice = button(info, 'art-choice', position, () => arrange(work.id, index));
        choice.dataset.place = index;
        add(choice, 'span', '', label);
      });
      if (slot >= 0) button(info, 'art-remove', 'Take down', () => arrange(null, slot));
    }
    body.scrollTop = 0;
    exit.focus({ preventScroll: true });
  }

  function selectable(el, work) {
    el.dataset.work = work.id;
    el.onclick = () => inspect(work);
    if (shop) return;
    el.draggable = true;
    el.querySelector('img').draggable = false;
    el.ondragstart = event => {
      event.dataTransfer.setData('application/x-tudor', work.id);
      event.dataTransfer.effectAllowed = 'move';
      if (body.scrollTop) requestAnimationFrame(() => { body.scrollTop = 0; });
    };
  }

  function wall(owned) {
    const slots = state.paintingSlots;
    const count = slots.filter(Boolean).length;
    const bar = add(root, 'div', 'art-bar');
    add(bar, 'b', '', count + ' of 3 on display');
    add(bar, 'span', '', (owned.length - count) + ' in storage');
    const rail = add(root, 'div', 'art-wall');
    slots.forEach((id, index) => {
      const work = painting(id);
      const slot = button(rail, 'art-slot', '', () => {
        target = target === index ? -1 : index;
        list();
        root.querySelectorAll('.art-slot')[index].focus({ preventScroll: true });
      });
      slot.setAttribute('aria-label', POSITIONS[index] + ' · ' + (work?.name || 'Empty'));
      slot.innerHTML = (work ? picture(work) : '<span>' + (target === index ? '×' : '+') + '</span>') +
        '<b>' + POSITIONS[index] + '</b>';
      if (work) selectable(slot, work);
      else {
        slot.disabled = !owned.length;
        slot.setAttribute('aria-pressed', String(target === index));
      }
      slot.ondragover = event => {
        if (event.dataTransfer.types.includes('application/x-tudor')) {
          event.preventDefault();
          slot.classList.add('art-over');
        }
      };
      slot.ondragleave = () => slot.classList.remove('art-over');
      slot.ondrop = event => {
        event.preventDefault();
        slot.classList.remove('art-over');
        const work = painting(event.dataTransfer.getData('application/x-tudor'));
        if (work && owns(work) && work.id !== id) arrange(work.id, index);
      };
    });
    add(root, 'p', 'art-hint', !owned.length ?
      'Find your first painting at Shipping Depot → Shop catalog → Paintings. Each costs ' + PAINTING_PRICE + ' gold.' :
      target >= 0 ? 'Choose a painting for the ' + POSITIONS[target].toLowerCase() + ' position. Select × to cancel.' :
      'Select a painting to inspect, move or take it down. You can also drag it to a position.');
  }

  function list() {
    root.replaceChildren();
    let items = PAINTINGS;
    if (shop) {
      const bar = add(root, 'div', 'art-bar');
      button(bar, 'art-back', '‹ Shop catalog', back);
      add(bar, 'b', 'art-stock');
      const hints = add(root, 'div', 'art-hint');
      add(hints, 'span', 'art-destination');
      if (online) add(hints, 'span', '', ' One copy per work across the entire firm.');
    } else {
      const owned = PAINTINGS.filter(owns);
      wall(owned);
      items = owned.filter(work => !state.paintingSlots.includes(work.id));
      if (items.length) add(root, 'h3', '', 'In storage');
    }
    const grid = add(root, 'div', 'art-grid');
    for (const work of items) {
      const card = add(grid, 'article', 'art-card');
      const view = button(card, 'art-preview', '', null);
      view.setAttribute('aria-label', 'View ' + work.name);
      add(view, 'span', 'art-picture').innerHTML = picture(work);
      add(view, 'b', '', work.name);
      add(view, 'small', '', caption(work));
      selectable(view, work);
      if (shop) offer(card, work);
    }
    refresh();
    body.scrollTop = 0;
  }

  list();
  return refresh;
}
