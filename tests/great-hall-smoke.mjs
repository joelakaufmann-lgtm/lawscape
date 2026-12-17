// Set PLAYWRIGHT_PATH and CHROME_PATH if needed. Optional --firm runs two
// test players against local wrangler dev with JUSTICES_STUB enabled only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile, mkdir} from 'node:fs/promises';
import {freshState} from '../js/state.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const base='http://127.0.0.1:'+Number(process.env.HALL_PORT||8796);
const dir=process.env.HALL_IMAGES, errors=[];
if(dir)await mkdir(dir,{recursive:true});
async function screenshot(page,key){
  if(dir) await page.screenshot({path:dir+'/'+key+'-'+page.viewportSize().width+'.png'});
}
const setup=async(width,online=false)=>{
  const page=await browser.newPage({viewport:{width,height:width<600?844:850},reducedMotion:'reduce',offline:!online,acceptDownloads:true});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  return page;
};
async function download(page,selector){
  const [f]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
  return readFile(await f.path(),'utf8');
}
const go=async(page,zone)=>{
  assert.equal(await page.evaluate(async z=>{await LS.enterZone(z);return LS.zone.id},zone),zone);
};
const station=(page,action)=>page.locator('[data-station="'+action+'"]').click();
async function start(page,who){
  const name=who+' Counsel';
  const query='dev_email='+who+Date.now()+'@example.com';
  const created=await page.request.post(base+'/api/account/act?'+query,{data:{clientId:'hall-'+Date.now(),seq:1,action:{type:'create_character',name}}});
  assert.equal((await created.json()).ok,true);
  await page.goto(base+'/game?online=1&'+query);
  await page.waitForFunction(()=>window.LS?.inGame&&LS.online?.status==='online');
  for(const z of ['hallway','lobby','street','great_hall']) await go(page,z);
}
async function openBust(page){
  await station(page,'chief_gallery');
  assert.equal(await page.locator('[data-justice]').count(),16);
  await page.locator('.justice-library input').fill('Lopez');
  await screenshot(page,'directory');
  await page.locator('.jl-talk').click();
  await page.locator('.jc-form').waitFor();
  assert.match(await page.locator('.jc-bar').innerText(),/Rehnquist/);
  await page.locator('[data-group=turns]').click();
}
async function solo(width){
  const page=await setup(width);
  const save={...freshState(),zone:'great_hall',pos:{x:4,y:17},visited:['great_hall','courtroom','supreme_chambers','judges_chambers']};
  save.clock.minute=570;
  await page.addInitScript(save=>{
    localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
  },save);
  await page.goto(new URL('../game.html',import.meta.url).href);
  await page.locator('#btn-continue').click();
  await page.waitForFunction(()=>window.LS?.inGame);
  await page.waitForFunction(()=>LS.renderer.focusZone==='great_hall');
  const missed=await page.evaluate(()=>LS.zone.props.filter(p=>p.type==='bust').filter(p=>{
    const {x,y}=LS.renderer.worldToScreen(p.x,p.y);
    return LS.targetAt(x,y-58*LS.renderer.viewScale)?.label!==p.interact.label;
  }).map(p=>p.short));
  assert.deepEqual(missed,[]);
  await openBust(page);
  await page.locator('[data-group=hypotheticals]').click();
  await page.locator('.jc-scroll summary').click();
  await page.waitForFunction(()=>{
    const bubble=document.querySelector('[data-speech=justice]');
    return bubble && bubble.getBoundingClientRect().bottom<=document.getElementById('panel-inner').getBoundingClientRect().top;
  },null,{timeout:4000});
  await screenshot(page,'statue');
  const chat=await download(page,'.jc-save');
  assert.match(chat,/Lopez/);assert.match(chat,/tile.loc.gov/);assert.equal(chat.match(/You —/g).length,2);
  await page.locator('.jc-done').click();
  await page.locator('#chat-input').fill('Local chat check');
  await page.locator('#chat-input').press('Enter');
  await page.locator('#chat-input').focus();
  assert.match(await download(page,'#save-chat'),/Local chat check/);
  await go(page,'courtroom');
  await station(page,'recess');
  await page.waitForFunction(()=>LS.npcs.filter(n=>n.def.talk==='mars_justice'&&n.def.visible()).length===9);
  await screenshot(page,'court');
  await station(page,'judge');
  await page.locator('.bench-greet').click();
  await page.getByRole('button',{name:'Ask a question',exact:true}).click();
  await page.locator('.jc-done').click();
  await station(page,'recess');
  await page.waitForFunction(()=>LS.npcs.filter(n=>n.place==='seat').length===9);
  for(const zone of ['supreme_chambers','judges_chambers']){
    await go(page,zone);
    await page.waitForFunction(z=>LS.renderer.focusZone===z,zone);
    await screenshot(page,zone);
    assert.equal(await page.evaluate(()=>{
      const prop=LS.zone.props.find(p=>p.type==='justice_shelves');
      const {x,y}=LS.renderer.worldToScreen(prop.x,prop.y);
      return LS.targetAt(x,y-96*LS.renderer.viewScale)?.label;
    }),'Supreme Court library');
    await station(page,'justice_library');
    await page.locator('.justice-library input').waitFor();
    assert.equal(await page.locator('[data-justice]').count(),116);
    await page.locator('.justice-library input').fill('Ketanji');
    assert.equal(await page.locator('[data-justice]').count(),1);
    assert.match(await page.locator('.justice-library article').innerText(),/Harvard/);
    await screenshot(page,'library');
    await page.locator('#panel-close').click();
  }
  await page.close();console.log('PASS solo',width);
}
try{
  if(!process.argv.includes('--firm'))for(const width of [1340,390]) await solo(width);
  else{
    assert.ok((await (await fetch(base+'/health')).json()).justicesStub);
    const a=await setup(1340,true), b=await setup(1300,true);
    await start(a,'Hall');await start(b,'Court');
    await openBust(a);
    await a.locator('.jc-send').click();
    await a.locator('.jc-profile').waitFor({state:'attached'});
    await a.locator('.jc-scroll summary').click();
    await screenshot(a,'firm');
    await b.locator('#chat-log').getByText(/Rehnquist/).first().waitFor();
    await a.locator('#justice-question').fill('unsent marker');
    const saved=await download(a,'.jc-save');
    assert.match(saved,/Test profile/);assert.doesNotMatch(saved,/unsent marker/);
    await a.locator('.jc-done').click();
    await go(a,'courtroom');await go(b,'courtroom');
    await station(a,'recess');
    const floor=p=>p.evaluate(()=>LS.npcs.filter(n=>n.def.talk==='mars_justice'&&n.def.visible()).length);
    assert.equal(await floor(a),9);assert.equal(await floor(b),4);
    await station(a,'judge');
    await a.locator('.bench-greet').click();
    await a.getByRole('button',{name:'Ask a question',exact:true}).click();
    await a.locator('[data-group=turns]').click();await a.locator('.jc-send').click();
    await a.locator('.jc-answer').waitFor({state:'attached'});
    await b.locator('#chat-log').getByText(/Roberts/).first().waitFor();
    console.log('PASS multiplayer · statue, private draft, shared exchange, individual recess, Chief Justice');
  }
  assert.deepEqual(errors,[]);
} catch(e) {
  for(const context of browser.contexts())for(const p of context.pages())await screenshot(p,'failure');
  throw e;
} finally{await browser.close()}
