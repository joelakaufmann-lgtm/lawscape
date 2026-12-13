import { painting } from '../js/data/paintings.js';
import { applyAccountAction, loadDoc } from './account-logic.mjs';

// One permanent row per work in the shared FirmRoom, independent of sockets,
// apartment assignments, and the lifetime of any one character.
export function installPaintings(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS paintings (id TEXT PRIMARY KEY, owner TEXT NOT NULL)');
}

export function soldPaintings(sql) {
  return sql.exec('SELECT id FROM paintings').toArray().map(row => row.id);
}

export function claimPainting(sql, id, owner) {
  if (!painting(id) || !owner) throw new Error('Invalid painting claim.');
  const added = sql.exec('INSERT INTO paintings (id,owner) VALUES (?,?) ON CONFLICT(id) DO NOTHING RETURNING id', id, owner).toArray();
  if (added.length) return { won: true, first: true };
  const [sale] = sql.exec('SELECT owner FROM paintings WHERE id=?', id).toArray();
  return { won: sale.owner === owner, first: false };
}

// Called under the account's input gate, including on restart. Validate the
// entire turn (including its sequence number) without recording a charge.
// Persist the request before contacting the firm. If the reply is lost the
// same owner can safely retry the claim before any other account action.
export async function purchasePainting(storage, ledger, order, claim) {
  const { email, now, clientId, seq, id } = order;
  const doc = loadDoc(storage.kv.get('doc'), email, now);
  const envelope = { clientId, seq, action: { type: 'buy_upgrade', id } };
  const staged = structuredClone(doc);
  const trial = applyAccountAction(staged, envelope, now, Math.random, undefined,
    { get: ledger.get, put() {} }, null, id);
  if (!trial.changed) return trial; // Invalid, stale, or an already ledgered retry.

  let won = false;
  if (trial.body.ok) {
    storage.kv.put('pendingPainting', order);
    won = await claim(email, id);
  }
  return storage.transactionSync(() => {
    let result = trial;
    if (trial.body.ok && !won) {
      // Discard the trial, including any audit. Record a normal sold-out
      // response against the unchanged account, so retries see the same loss.
      result = applyAccountAction(doc, envelope, now, Math.random, undefined, ledger);
      storage.kv.put('doc', doc);
    } else {
      ledger.put(clientId, seq, { status: trial.status, body: trial.body });
      storage.kv.put('doc', staged);
    }
    storage.kv.delete('pendingPainting');
    return result;
  });
}
