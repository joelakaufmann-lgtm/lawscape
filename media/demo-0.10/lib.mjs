// Shared helpers for the 0.10 demo capture scripts: an isolated headless
// browser, a synthetic save, and "click this tile" on the game canvas.
import { chromium } from '/Users/joelarthurkaufmann/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import path from 'node:path';
import { gridToScreen } from '../../js/engine/iso.js';
import { freshState } from '../../js/state.js';

export const BASE = process.env.LAWSCAPE_DEMO_URL || 'http://localhost:8788';
export const OUT = path.join(import.meta.dirname, 'captures');
export const EXE = '/Users/joelarthurkaufmann/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell';
export const VIEW = { width: 1600, height: 1000 };
export const launch = () => chromium.launch({ headless: true, executablePath: EXE });

export const UPGRADES = ['monitor', 'subscription', 'liz_chair', 'houseplants', 'paralegal', 'work_phone', 'artwork', 'mattress', 'coffee', 'wardrobe_rack', 'homedesk', 'kitchen', 'cityview', 'espresso', 'snack_fridge'];
export function demoSave(extra = {}) {
  const seed = { ...freshState(), name: 'Alex Barrister', gender: 'nonbinary', gold: 1240, ethics: 88, streak: 3, casesDone: 9, correctDone: 8,
    billableStudyMs: 47 * 60_000 + 12_000, documentsReviewed: 4, practicePack: 'mixed', zone: 'office', pos: { x: 6, y: 8 },
    skin: 3, hair: 6, hairStyle: 7, eye: 2, glasses: true, suitColor: '#1f3a5f', tieColor: '#b8912f', upgrades: UPGRADES, ...extra };
  seed.apprenticeship.introduced = true;
  return seed;
}
export const BOARD = [['Morgan Q.C.', 212], ['Priya Advocate', 187], ['Sam Solicitor', 154], ['Dana Esq.', 121], ['Kai Counsel', 96]]
  .map(([name, m], i) => ({ runId: 'demo-' + i, name, billableMs: m * 60_000, endedAt: 1_750_000_000_000 + i }));

export async function newPage(browser, { scale = 2 } = {}) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
export const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.lawscapeReady === 'true');
export const wait = (page, ms) => page.waitForTimeout(ms);
export const shot = (page, sel, name) => page.locator(sel).screenshot({ path: path.join(OUT, name + '.png') });
export const full = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

// Click a tile, given where the attorney stands (the camera is centred on them) and the zoom.
export async function clickTile(page, me, tile, zoom = 1) {
  const a = gridToScreen(me.x, me.y), b = gridToScreen(tile.x, tile.y);
  const box = await page.locator('#world').boundingBox();
  await page.mouse.click(box.x + box.width / 2 + (b.x - a.x) * zoom, box.y + box.height / 2 + (b.y - a.y + 40) * zoom + (tile.dy || 0));
}
