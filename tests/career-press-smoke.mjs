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
  p.on('pageerror',error=>{errors.push(error.message);console.error(error);});
  const save=zone&&{...freshState(),zone,pos:ZONES[zone].spawn,career:'in-house'};
  await p.addInitScript(save=>{
    if(save)localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
  },save);
  await p.goto(new URL('../dist/game.html',import.meta.url).href);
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
    await l.waitForSelector('#places [data-check]');
    assert.equal(await l.locator('#places [data-check]').count(),56);
    assert.equal(await l.locator('#places a[href$="/opinions-index.md"]').count(),56);
    assert.equal(await l.locator('.source-review').innerText(),'Pending independent legal review');
    await l.selectOption('#status','reviews');
    assert.equal(await l.locator('#places .place').count(),48);
    await l.fill('#state','Order 2026-42');
    assert.match(await l.locator('#places').innerText(),/Kentucky/);
    await l.click('#places summary');
    assert.match(await l.locator('#places').innerText(),/Order 2026-42/);
    await fit(l);
    await screenshot(l,'catalogue-'+width);
    await l.locator('#state').fill('Oklahoma');
    await l.selectOption('#status','Evidence');
    assert.equal(await l.locator('#places .place').count(),1);
    await l.click('[data-check=ok]');
    await l.click('[data-source-answer="0"]');
    await l.click('[data-panel=atlas]');
    await l.selectOption('#status','missed');
    assert.equal(await l.locator('#places .place').count(),1);
    await l.click('[data-check=ok]');
    await l.click('#retry-check');
    for(const q of SOURCE_CHECKS) {
      await l.selectOption('#check-picker',q.code);
      assert.equal(await l.locator('.source-review').innerText(),'Pending independent legal review');
      await l.click('[data-source-answer="'+q.correct+'"]');
      assert.equal(await l.locator('#feedback .source-review').innerText(),'Pending independent legal review');
      await fit(l);
    }
    assert.match(await l.locator('#check-count').innerText(),/59 correct · 0 to review/);
    await screenshot(l,'checks-'+width);
    await l.selectOption('#check-topic','Roles');
    await l.click('#reset-checks');
    await l.selectOption('#check-topic','');
    const roles=SOURCE_CHECKS.filter(q=>q.topic==='Roles').length;
    assert.ok((await l.locator('#check-count').innerText()).includes((59-roles)+' of 59 tried'));
    await l.click('[data-panel=world]');
    await l.selectOption('#guide-kind','lessons');
    assert.equal(await l.locator('#guides .place').count(),10);
    await l.fill('#guide-query','Hong Kong barristers');
    assert.match(await l.locator('#guides').innerText(),/7 decision lessons · Live access only/);
    await l.locator('#guides').scrollIntoViewIfNeeded();
    await screenshot(l,'world-'+width);
    await l.close();
  }
  const school=await open(1280,'law_school');
  await school.evaluate(()=>window.LS.runAction('ethics_question'));
  assert.equal(await school.locator('.npc-panel select option').count(),57);
  await school.selectOption('.npc-panel select','dc');
  await school.getByRole('button',{name:'Client funds',exact:true}).click();
  assert.match(await school.locator('.npc-panel').innerText(),/No local rule shelf/);
  await school.selectOption('.npc-panel select','nv');
  assert.match(await school.locator('.npc-panel').innerText(),/1.15/);
  await school.selectOption('.npc-panel select','mp');
  await school.getByRole('button',{name:'Try a source check'}).click();
  assert.equal(await school.inputValue('#check-picker'),'mp');
  await school.close();

  const mail=await open(1280,'office');
  const record=()=>mail.evaluate(()=>{
    const {practicePack,gold,ethics,casesDone,seen,billableStudyMs}=window.LS.state;
    return {practicePack,gold,ethics,casesDone,seen,billableStudyMs};
  });
  await mail.click('#btn-mail');
  await mail.selectOption('#email-pack','me');
  await mail.waitForFunction(()=>window.LS.state.practicePack==='me');
  const before=await record();
  await mail.click('#mail-sources');
  assert.equal(await mail.inputValue('#check-picker'),'me');
  await mail.click('[data-source-answer="0"]');
  assert.equal(await mail.evaluate(()=>window.LS.billableStudyActive()),false);
  await mail.click('#return-to-mail');
  assert.equal(await mail.inputValue('#email-pack'),'me');
  assert.deepEqual(await record(),before);
  await mail.click('#email-close');
  await mail.click('#btn-journal');
  await mail.click('[data-desk-tab=firm]');
  await mail.click('[data-action=us-sources]');
  assert.equal(await mail.locator('#places [data-check]').count(),56);
  await mail.close();

  const linda=await open(1280,'linda_office');
  await linda.evaluate(()=>window.LS.runAction('sit',window.LS.zone.props.find(p=>p.interact?.action==='sit')));
  await linda.getByRole('button',{name:'Talk to Linda'}).click();
  await linda.getByRole('button',{name:'Change case assignments'}).click();
  await linda.click('#assignment-sources');
  assert.equal(await linda.locator('#places [data-check]').count(),56);
  await linda.close();
  const bar=await open(1280,'registry');
  await bar.evaluate(()=>window.LS.runAction('registry'));
  await bar.getByRole('button',{name:/Explore ethics sources/}).click();
  await bar.fill('#state','ME');
  assert.equal(await bar.locator('#places [data-check]').count(),1);
  await bar.click('[data-check=me]');
  assert.match(await bar.locator('.study-ui h3').innerText(),/Maine/);
  await bar.close();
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
  console.log('Career creation, route, two press paths, replay, 59 checks, filters and café passed.');
}finally{await browser.close();}
