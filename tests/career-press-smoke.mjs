// Optional offline Playwright smoke. Set PLAYWRIGHT_PATH or CHROME_PATH when
// these aren't on the usual search paths. Exercises only throwaway solo saves.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { freshState } from '../js/state.js';
import { ZONES } from '../js/world/zones.js';
import { SOURCE_CHECKS } from '../js/data/source-checks.js';
import { CAREERS } from '../js/data/careers.js';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const errors=[];
async function open(width,zone){
  const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width,height:850}});
  p.setDefaultTimeout(12000);
  p.on('pageerror',error=>errors.push(error.message));
  const save=zone&&{...freshState(),zone,pos:ZONES[zone].spawn,career:'in-house'};
  await p.addInitScript(save=>{
    if(save)localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
  },save);
  await p.goto(new URL('../game.html',import.meta.url).href);
  if(zone){
    await p.click('#btn-continue');
    await p.waitForFunction(zone=>window.LS.zone?.id===zone&&window.LS.inGame,zone);
  }
  return p;
}
async function fit(p){
  assert.equal(await p.locator('#panel-inner').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
}
async function screenshot(p,name){
  if(process.env.CAREER_SHOTS)await p.screenshot({path:process.env.CAREER_SHOTS+'/'+name+'.png',animations:'disabled'});
}
try{
  const creator=await open(1280);
  await creator.click('#btn-new');
  await creator.check('input[name=career][value=prosecution]');
  await screenshot(creator,'creator');
  await creator.click('#btn-start');
  await creator.waitForFunction(()=>window.LS.state.career==='prosecution'&&window.LS.inGame);
  await creator.click('#btn-travel');
  await creator.getByText('District Attorney · Call Mateo from DA reception').click();
  assert.equal(await creator.locator('[data-travel=attorneys_lobby]').getAttribute('aria-pressed'),'true');
  await creator.close();
  for(const width of [1280,390]){
    const p=await open(width,'newsroom');
    const button=name=>p.getByRole('button',{name}).click();
    await p.click('[data-station=press]');
    await p.getByText(CAREERS['in-house'].question).waitFor();
    await fit(p);
    await screenshot(p,'press-'+width);
    await button(/Tell them privileged information/);
    await button('Confirm disclosure');
    await p.getByText(CAREERS['in-house'].headline).waitFor();
    await button('My headlines');
    await button('Change career path');
    await button(/Switch to Public Defender/);
    await button('Decline to comment');
    await button('Practice another answer');
    await button('Tell them privileged information');
    await p.getByText(CAREERS.defense.headline).waitFor();
    assert.deepEqual(await p.evaluate(()=>[window.LS.state.career,window.LS.state.ethics,window.LS.state.mineral.statements]),['defense',55,{'in-house':'privileged',defense:'decline'}]);
    await p.close();

    const l=await open(width,'law_library');
    await l.click('[data-station=us_atlas]');
    await l.selectOption('#status','reviews');
    assert.equal(await l.locator('#places .place').count(),47);
    await l.fill('#state','Order 2026-42');
    assert.match(await l.locator('#places').innerText(),/Kentucky/);
    await fit(l);
    await screenshot(l,'catalogue-'+width);
    await l.locator('#state').fill('Oklahoma');
    await l.selectOption('#status','Index only');
    assert.equal(await l.locator('#places .place').count(),1);
    await l.click('[data-check=ok]');
    await l.click('[data-source-answer="0"]');
    await l.click('#retry-check');
    for(const q of SOURCE_CHECKS) {
      await l.selectOption('#check-picker',q.code);
      await l.click('[data-source-answer="'+q.correct+'"]');
      await fit(l);
    }
    assert.match(await l.locator('#check-count').innerText(),/10 correct/);
    await screenshot(l,'checks-'+width);
    await l.click('#reset-checks');
    await l.click('[data-panel=world]');
    await l.selectOption('#guide-kind','lessons');
    assert.equal(await l.locator('#guides .place').count(),10);
    await l.fill('#guide-query','Hong Kong barristers');
    assert.match(await l.locator('#guides').innerText(),/7 decision lessons · Live access only/);
    await l.locator('#guides').scrollIntoViewIfNeeded();
    await screenshot(l,'world-'+width);
    await l.close();
  }
  const cafe=await open(1280,'steakhouse');
  const sit=()=>cafe.evaluate(()=>window.LS.runAction('steakhouse_booth',window.LS.zone.props.find(p=>p.type==='grillseat')));
  await sit();
  await cafe.getByRole('button',{name:/Martian harvest bowl/}).click();
  await cafe.getByRole('button',{name:/Eat Martian harvest bowl/}).click();
  await cafe.locator('.actor-speech[data-speech=dialogue]').filter({hasText:'come back later'}).waitFor();
  await cafe.getByRole('button',{name:'Stand up'}).click();
  await sit();
  assert.match(await cafe.locator('#dialogue-text').textContent(),/come back later.*60 game minutes/);
  assert.equal(await cafe.evaluate(()=>window.LS.player.activity==='sitting'),false);
  await screenshot(cafe,'cafe');
  await cafe.close();
  assert.deepEqual(errors,[]);
  console.log('Career creation, route, two press paths, replay, ten checks, filters and café passed.');
}finally{await browser.close();}
