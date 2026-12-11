// Captures real LawScape 0.10 UI for the demo film. Solo screens use a
// synthetic save; online screens use four throwaway attorneys signed in to a
// local `wrangler dev` (dev identities, throwaway --persist-to state).
// Usage: node capture.mjs [solo|online]   (default: both)
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { launch, newPage, ready, wait, full, shot, clickTile, demoSave, BOARD, BASE, OUT } from './lib.mjs';

const which = process.argv[2] || 'both';
const browser = await launch();
const receipt = { base: BASE, errors: [], notes: [] };
const visible = (page, sel) => page.locator(sel).isVisible();
async function dismiss(page) { if (await visible(page, '#dialogue')) { await page.locator('#dialogue-choices button').last().click(); await wait(page, 250); } }
async function travel(page, label) {
  await dismiss(page); if (await visible(page, '#panel')) await page.locator('#panel-close').click();
  await page.locator('#btn-travel').click(); await wait(page, 300);
  await page.locator('#dialogue-choices button', { hasText: label }).click(); await wait(page, 900);
}

// ------------------------------------------------------------------ solo
async function solo() {
  const page = await newPage(browser);
  const seedAt = async (zone, pos) => {
    await page.goto(BASE + '/game.html'); await ready(page);
    await page.evaluate(({ seed, board }) => { localStorage.setItem('lawscape_save_v2', JSON.stringify(seed)); localStorage.setItem('lawscape_billable_board_v1', JSON.stringify(board)); }, { seed: demoSave({ zone, pos }), board: BOARD });
    await page.reload(); await ready(page); await wait(page, 300);
  };
  await seedAt('office', { x: 6, y: 8 });
  await shot(page, '#title-screen .title-card', 'title');
  await page.locator('#btn-continue').click(); await wait(page, 900);
  await full(page, 'office-full');
  await page.locator('#btn-settings').click(); await wait(page, 400);
  await shot(page, '#panel-inner', 'settings');
  await page.locator('#panel-close').click();

  // Linda's zen garden: rake real grooves with the mouse.
  await seedAt('linda_office', { x: 3, y: 5 });
  await page.locator('#btn-continue').click(); await wait(page, 900);
  await clickTile(page, { x: 3, y: 5 }, { x: 1, y: 3 }); await wait(page, 2500);
  await shot(page, '#panel-inner', 'zen-0');
  const box = await page.locator('#panel-body canvas').boundingBox();
  const rake = async (from, to) => { for (let y = from; y < to; y += 14) { await page.mouse.move(box.x + 26, box.y + y); await page.mouse.down(); await page.mouse.move(box.x + box.width - 26, box.y + y, { steps: 14 }); await page.mouse.up(); } };
  await rake(24, box.height * 0.55); await wait(page, 200);
  await shot(page, '#panel-inner', 'zen-1');
  await rake(box.height * 0.55, box.height - 16); await wait(page, 600);
  await shot(page, '#panel-inner', 'zen-2');
  receipt.notes.push('zen: ' + (await page.locator('#panel-body').innerText()).replace(/\s+/g, ' ').slice(0, 200));
  await page.locator('#panel-close').click().catch(() => {});

  // Jim's screened file cabinet.
  await seedAt('corner_office', { x: 2, y: 6 });
  await page.locator('#btn-continue').click(); await wait(page, 900);
  await clickTile(page, { x: 2, y: 6 }, { x: 1, y: 3, dy: -30 }); await wait(page, 3000);
  await full(page, 'x-conflict'); if (await visible(page, '#dialogue')) await shot(page, '#dialogue', 'conflict');
  receipt.notes.push('conflict: ' + (await page.locator('#dialogue').innerText({ timeout: 2000 }).catch(() => 'none')).replace(/\s+/g, ' '));
  receipt.errors.push(...page.errors);
}

// ------------------------------------------------------------------ online
async function online() {
  const run = Date.now().toString(36);
  async function join(n, name) {
    const page = await newPage(browser);
    await page.goto(`${BASE}/game.html?dev_email=demo${n}-${run}@example.com`); await ready(page);
    await page.locator('#btn-online').click(); await wait(page, 1200);
    if (await visible(page, '#creator')) {
      if (n > 1) for (let i = 0; i < n; i++) await page.locator('#btn-creator-random').click();
      await page.locator('#c-name').fill(name); await page.locator('#btn-start').click(); await wait(page, 1500);
    }
    await dismiss(page);
    return page;
  }
  const alex = await join(1, 'Alex Barrister'), priya = await join(2, 'Priya Advocate'), sam = await join(3, 'Sam Solicitor'), morgan = await join(4, 'Morgan Q.C.');
  const all = [alex, priya, sam, morgan];
  for (const page of all) await travel(page, 'Associates');
  const spawn = { x: 9, y: 11 };
  async function claim(page, desk, label, capture) {
    await clickTile(page, spawn, desk); await wait(page, 3200);
    await page.locator('#desk-name').fill(label);
    if (capture) await shot(page, '#panel-inner', 'desk-name');
    await page.locator('#desk-name-form button').click(); await wait(page, 900);
  }
  await claim(alex, { x: 6, y: 8 }, 'Appeals Corner', true);
  await claim(priya, { x: 10, y: 8 }, 'Privilege Desk');
  await claim(sam, { x: 6, y: 3 }, 'Conflicts Check');
  await clickTile(morgan, spawn, { x: 9, y: 6 }); await wait(morgan, 2200);
  const say = async (page, text) => { await page.locator('#chat-input').fill(text); await page.locator('#chat-input').press('Enter'); await wait(page, 500); };
  await say(priya, 'Anyone seen the Hardsell memo?');
  await say(sam, 'Check the conflict wall first.');
  await say(morgan, 'Billable board says I am winning.');
  await say(alex, 'On it. Sidebar after?');
  await wait(alex, 500);
  await alex.keyboard.press('Escape'); await alex.locator('#world').hover();
  await full(alex, 'floor-full');
  await shot(alex, '#chat', 'chat');
  await alex.locator('#btn-mail').click(); await wait(alex, 500);
  if (await visible(alex, '#email-window')) { await shot(alex, '#email-window', 'inbox-desk'); await alex.locator('#email-close').click(); }

  // The bench: put a question to Justice Holmes (local stub; the ruling text itself is not used in the film).
  await travel(alex, 'Courtroom'); await wait(alex, 600);
  await full(alex, 'courtroom-full');
  await alex.locator('#room-service').click(); await wait(alex, 1200);
  if (await visible(alex, '#panel')) {
    await shot(alex, '#panel-inner', 'holmes-bench');
    const field = alex.locator('#panel-body textarea').first();
    await field.fill('A client admits the affidavit we filed last week is false. Must I tell the court?');
    await shot(alex, '#panel-inner', 'holmes-ask');
    await alex.locator('#holmes-ask').click(); await wait(alex, 1200);
    await shot(alex, '#panel-inner', 'holmes-sent');
    await wait(alex, 6000);
    await alex.locator('#panel-close').click();
  } else receipt.notes.push('holmes bench did not open: ' + (await alex.locator('#dialogue').innerText().catch(() => '')));
  await travel(alex, 'Associates');
  await clickTile(alex, spawn, { x: 6, y: 8 }); await wait(alex, 3200);
  if (await visible(alex, '#panel')) { await alex.locator('#desk-name-form button').click(); await wait(alex, 900); }
  await alex.locator('#btn-mail').click(); await wait(alex, 600);
  await shot(alex, '#email-window', 'inbox-chambers');
  receipt.notes.push('inbox: ' + (await alex.locator('#email-inbox').innerText()).replace(/\s+/g, ' ').slice(0, 400));
  await alex.locator('#email-close').click();

  // The Tudor: lift, residents, a doorbell and a visit.
  await travel(priya, 'Apartment');
  await travel(alex, 'Apartment'); await full(alex, 'apartment-full');
  await clickTile(alex, { x: 4, y: 7 }, { x: 4, y: 8 }); await wait(alex, 1800);
  await full(alex, 'hallway-full');
  await clickTile(alex, { x: 5, y: 2 }, { x: 5, y: 0 }); await wait(alex, 1800);
  await shot(alex, '#dialogue', 'lift');
  await alex.locator('#dialogue-choices button', { hasText: 'Lobby' }).click(); await wait(alex, 900);
  await full(alex, 'lobby-full');
  await clickTile(alex, { x: 4, y: 2 }, { x: 1, y: 0 }); await wait(alex, 2200);
  await shot(alex, '#panel-inner', 'residents');
  await alex.locator('#panel-close').click();
  // Back up to the first floor to ring the neighbour's bell (Alex has 1A, Priya 1B).
  await travel(alex, 'Apartment');
  await clickTile(alex, { x: 4, y: 7 }, { x: 4, y: 8 }); await wait(alex, 1800);
  await clickTile(alex, { x: 5, y: 2 }, { x: 8, y: 0 }); await wait(alex, 2600);
  await full(alex, 'ring-full');
  await wait(priya, 300);
  await shot(priya, '#dialogue', 'doorbell');
  await full(priya, 'doorbell-full');
  await priya.locator('#dialogue-choices button', { hasText: 'Let them in' }).click(); await wait(alex, 1500);
  await full(alex, 'visit-full');
  receipt.notes.push('visit zone: ' + (await alex.locator('#hud-zone').innerText()));
  for (const page of all) receipt.errors.push(...page.errors);
}

try {
  if (which !== 'online') await solo();
  if (which !== 'solo') await online();
} finally {
  await writeFile(path.join(OUT, `receipt-${which}.json`), JSON.stringify({ ...receipt, note: 'Current local build. Synthetic demo save and throwaway local dev identities; no personal save or deployed data was read.' }, null, 2));
  console.log(JSON.stringify(receipt, null, 1));
  await browser.close();
}
