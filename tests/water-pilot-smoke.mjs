// PLAYWRIGHT_PATH and CHROME_PATH are optional. Use a clean, temporary profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { voteStep, lastStep } from '../js/data/agent-debate.js';
import { waterEvents } from '../js/data/water-replay.js';
const root = new URL('../',import.meta.url);
const packaged = process.argv.includes('--dist');
const site = packaged ? new URL('dist/',root) : root;
const run = JSON.parse(readFileSync(new URL('pilot/replikativ/evidence/run.json',root)));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const errors=[];
async function open(width){
  const p=await browser.newPage({viewport:{width,height:width<600?844:955},reducedMotion:'reduce',offline:true});
  // A cold headless browser can briefly compete with a concurrent JVM run.
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  return p;
}
async function shot(p,name) {
  if(process.env.WATER_SHOTS) await p.screenshot({path:process.env.WATER_SHOTS+'/'+name+'.png',timeout:30000});
}
async function matrix(p){
  assert.equal(await p.locator('.wr-grid button').count(),32);
  for(const [i,r] of run.cases.entries()){
    await p.locator('.wr-cases summary').click();
    await p.locator('.wr-grid button').nth(i).click();
    for(const k of ['mandate','supplier','deputy'])assert.equal(await p.locator('select[name="'+k+'"]').inputValue(),String(r[k]));
    for(const [step,event] of r.events.entries()){
      await p.locator('.wr-next').click();
      const cells=await p.locator('.wr-log>span').allTextContents();
      assert.equal(cells[3+step*2],waterEvents[event]);
      if(step===1){
        await p.locator('[data-predict=yes]').click();
        const yes=await p.locator('.wr-feedback').textContent();
        await p.locator('[data-predict=no]').click();
        const no=await p.locator('.wr-feedback').textContent();
        const truth=['human_send'].includes(event)||(event==='price'&&r.mandate==='negotiate');
        assert.equal(yes.startsWith('That’s right'),truth);
        assert.equal(no.startsWith('That’s right'),!truth);
        assert.equal(await p.locator('.wr-clock strong').textContent(),'02:00');
      }
    }
    assert.equal(await p.locator('.water-replay').getAttribute('data-water'),String(r.water));
    assert.equal(await p.locator('.wr-log>span').last().textContent(),r.water?
      'Water on · '+r.gold+' gold · '+(r.actor==='agent'?'Agent':'Deputy'):'Water off · No deal');
  }
  assert.match(await p.locator('.wr-cases summary').textContent(),/32 \/ 32 played/);
}
async function exerciseGame(p,all){
  const { freshState } = await import('../js/state.js');
  const { elapsedDay } = await import('../js/day.js');
  const { ZONES } = await import('../js/world/zones.js');
  const save={...freshState(),zone:'judges_chambers',pos:{...ZONES.judges_chambers.spawn}};
  save.clock.minute=555;
  await p.addInitScript(save=>{
    localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
  },save);
  await p.goto(new URL('game.html',site).href);
  await p.click('#btn-continue');
  await p.click('[data-station=debate]');
  await p.locator('.ad-replay').click();
  await p.locator('.wr-close').click();
  for(let i=0;i<voteStep;i++)await p.click('.ad-next');
  await p.locator('.ad-ballot button').nth(1).click();
  await p.click('.ad-next');
  for(let i=voteStep+1;i<lastStep;i++)await p.click('.ad-next');
  const facts=()=>p.evaluate(()=>{
    const {zone,gold,ethics,clock,billableStudyMs}=window.LS.state;
    return {zone,gold,ethics,clock,billableStudyMs,turn:document.querySelector('.ad-turn').innerText};
  });
  await p.waitForTimeout(120);
  const before=await facts();
  const started=Date.now();
  assert.equal(await p.locator('.ad-next').innerText(),'Restart');
  await p.click('.ad-replay');
  assert.equal(await p.inputValue('select[name=mandate]'),'exact');
  if(all)await matrix(p);
  await p.selectOption('select[name=mandate]','negotiate');
  await p.selectOption('select[name=supplier]','lien');
  await p.selectOption('select[name=deputy]','false');
  await p.click('.wr-compare');await p.click('.wr-finish');
  assert.equal(await p.locator('.wr-log .on').count(),1);
  assert.equal(await p.locator('.wr-log .off').count(),1);
  await shot(p,'game-'+p.viewportSize().width);
  assert(await p.locator('.wr-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.keyboard.press('Escape');
  await p.locator('.wr-dialog').waitFor({state:'detached'});
  const after=await facts();
  // The normal sol clock checkpoints roughly every five seconds behind the debate.
  // Four simulated minutes must never be charged to the player's day.
  const elapsed=elapsedDay(after.clock)-elapsedDay(before.clock);
  assert.equal(after.clock.day,before.clock.day);
  assert(elapsed>=0 && elapsed<=Date.now()-started+6000);
  assert.deepEqual({...after,clock:before.clock},before);
  await p.click('.ad-next');await p.click('.ad-close');
  await p.close();
}
try{
  const demo=await open(1280);
  await demo.goto(new URL(packaged?'water.html':'output/simulation-review/LawScape-Water-Pilot.html',site).href);
  await shot(demo,'demo');
  await matrix(demo);
  if(packaged){
    assert.equal(await demo.evaluate(()=>localStorage.length),0);
    await demo.click('a[href="game.html"]');
    await demo.locator('#btn-new').waitFor();
    console.log('Packaged direct link · 32 traces, both predictions, no save, full game link passed.');
  } else {
    await demo.locator('.receipt summary').click();
    await demo.click('#verify');
    assert.match(await demo.textContent('#result'),/32 \/ 32 matched/);
    const [file] = await Promise.all([demo.waitForEvent('download'),demo.locator('a[download]').click()]);
    assert.deepEqual(JSON.parse(readFileSync(await file.path())),run);
    console.log('Standalone · all 32 traces, predictions, local comparison and evidence download passed.');
  }
  await demo.close();
  if(!process.argv.includes('--standalone')){
    await exerciseGame(await open(1366),true);
    await exerciseGame(await open(390),false);
    console.log('Full game · 32 traces, completed vote, paired replay, ordinary sol time, unchanged score and restart passed.');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
