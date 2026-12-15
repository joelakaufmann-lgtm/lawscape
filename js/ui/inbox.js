// Keep reading state per run. Answers and rewards stay in the game reducer.
export function createDelivery(random = Math.random, storage) {
  let key, rows, remaining, last, savedAt = 0;
  function save() {
    try { (storage || localStorage).setItem(key, JSON.stringify({remaining, rows:[...rows]})); }
    catch { /* In-memory delivery still works without storage. */ }
  }
  function select(runId) {
    const next = 'lawscape_inbox_v1/' + runId;
    if (next === key) return;
    if (key) save();
    key = next;
    remaining = 0;
    rows = new Map();
    last = null;
    try {
      const saved = JSON.parse((storage || localStorage).getItem(key));
      if (Array.isArray(saved?.rows) && saved.remaining >= 0 && saved.remaining <= 60000) {
        rows = new Map(saved.rows);
        remaining = Number(saved.remaining);
      }
    } catch { /* No usable prior queue. */ }
  }
  return {
    get(runId,id) { select(runId); return rows.get(id); },
    read(runId,id) {
      select(runId);
      const row = rows.get(id);
      if (row && !row.read) { row.read = true; save(); }
    },
    reset(runId,cases) {
      select(runId);
      for (const item of cases) rows.delete(item.id);
      remaining = 0;
      save();
    },
    pause() { last = null; if (key) save(); },
    tick(runId,now,candidates,stamp) {
      select(runId);
      // Never accrue a backlog while a tab is suspended.
      const elapsed = last == null ? 0 : Math.min(1500,Math.max(0,now-last));
      last = now;
      remaining = Math.max(0,remaining - elapsed);
      if (!remaining) {
        const item = candidates().find(q => !rows.has(q.id));
        if (item) {
          rows.set(item.id, {stamp:stamp(),read:false});
          remaining = Math.round(30000 + 30000 * random());
          savedAt = now;
          save();
          return item;
        }
      }
      if (remaining && now - savedAt >= 5000) { save(); savedAt = now; }
    },
  };
}

export function filterInbox(inbox, term = '') {
  const search = inbox.querySelector('input[type=search]');
  const status = inbox.querySelector('[role=status]');
  search.value = term;
  search.oninput = () => {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const row of inbox.querySelectorAll('.mail-row')) {
      row.hidden = !!query && !row.textContent.toLowerCase().includes(query);
      if (!row.hidden) matches++;
    }
    status.textContent = matches + (query ? matches === 1 ? ' match' : ' matches' : matches === 1 ? ' message' : ' messages');
  };
  search.oninput();
}
