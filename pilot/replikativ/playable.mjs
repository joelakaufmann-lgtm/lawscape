// Standalone local rehearsal of the game UI. No account or network dependency.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSync } from 'esbuild';
import { waterPackVerified } from '../../js/data/water-replay.js';
import { WATER_REPLAY_PACK } from '../../js/data/water-replay-pack.js';

const root = resolve(import.meta.dirname,'../..');
const out = resolve(root,'output/simulation-review');
const read = p=>readFileSync(resolve(root,p),'utf8');
const run = read('pilot/replikativ/evidence/run.json');
const evidence = JSON.parse(run);
assert(waterPackVerified);
assert.deepEqual(WATER_REPLAY_PACK.cases,evidence.cases);
assert.equal(createHash('sha256').update(read('js/data/water-replay-pack.js')).digest('hex'),evidence.summary.pack_sha256);
const style = read('css/justice-chat.css').split('/* Water replay */')[1];
assert(style?.includes('.water-replay'));
const script = buildSync({
  stdin:{contents:`
  import { mountWaterReplay } from './js/ui/water-replay.js';
  import { waterReference, waterReplay, waterPackVerified } from './js/data/water-replay.js';
  import fixture from './pilot/replikativ/fixtures/water-v1.json';
  const host=document.querySelector('#play');
  mountWaterReplay(host,null);
  const check=document.querySelector('#verify');
  check.onclick=()=>{
    const same=(a,b)=>Object.keys(b).length===Object.keys(a).length&&Object.keys(b).every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]));
    const passed=fixture.cases.filter(row=>{
      const {mandate,supplier,deputy}=row,input={mandate,supplier,deputy};
      return waterPackVerified && same(waterReference(input),row) && same(waterReplay(input),row);
    }).length;
    document.querySelector('#result').textContent=passed+' / 32 matched in this browser. '+(passed===32?'All four minutes and outcome fields agree.':'Rebuild and check the pack.');
  };
  `,resolveDir:root},bundle:true,write:false,format:'iife',target:'es2022',legalComments:'none',
}).outputFiles[0].text;
const text=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>LawScape · Four minutes for water</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#d5e2e9;font:15px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;background:radial-gradient(ellipse at 84% 8%,#392f32,transparent 55%),linear-gradient(150deg,#122839,#070f19 60%);min-height:100vh}
main{width:min(960px,96%);margin:auto;padding:18px 0 36px}.top{display:flex;align-items:center;justify-content:space-between;gap:16px;color:#efd4a5;margin:0 4px 15px}.top h1{margin:0;color:#fff4df;font:normal 29px/1 Georgia,serif;letter-spacing:-1px}.top span{font:600 11px/1.25 monospace;letter-spacing:.13em;text-transform:uppercase;text-align:right}
#play{box-shadow:0 20px 80px #02060d63;border-radius:15px}
.receipt{border:1px solid #334955;padding:13px 20px;border-radius:11px;margin-top:16px;background:#0c1825;color:#c2d8db;font-size:14px}
.receipt summary{cursor:pointer;color:#a8eed9;font-weight:600}.receipt summary span{color:#ccdee3;font-weight:400}
.receipt a,.receipt button{cursor:pointer;font:600 14px/1.35 inherit;font-family:inherit;font-weight:600;font-size:14px;color:#ffd097;background:none;border:none;padding:7px 0;text-decoration:underline;text-underline-offset:3px}
.receipt #result{margin:.5em 0;color:#a8eed9}.receipt a{display:inline-block;margin-left:15px}.receipt :focus-visible{outline:2px solid #fff}
@media(max-width:500px){main{width:100%;padding:15px 6px}.top h1{font-size:25px}.top span{font-size:10px}.receipt{padding:13px}.receipt a{margin:0 12px 0 0;display:block}}
${style}</style></head><body><main>
<div class="top"><h1>LawScape</h1><span>District Court &nbsp; / &nbsp; Water pilot</span></div>
<div id="play"></div>
<details class="receipt"><summary>32 / 32 verified <span> · Replikativ run and local checks</span></summary>
<p>The pilot ran 128 proposals through Dvergr and Simmis. Datahike checked each timeline against a common starting point. Ten of the 32 possible paths restore water. The other 22 close without a deal.</p>
<p>This file plays the recorded results offline. The check below compares them with the JavaScript rules and original test cases. It does not start Java or contact a service.</p>
<button id="verify" type="button">Check all 32 locally</button>
<a download="lawscape-replikativ-run.json" href="data:application/json;base64,${Buffer.from(run).toString('base64')}">Save JVM evidence ↓</a>
<div id="result" role="status"></div></details></main>
<script>${script.replaceAll('</script','<\\/script')}</script></body></html>`;
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,'LawScape-Water-Pilot.html'),text);
console.log('Created standalone Water Pilot with verified JVM results.');
