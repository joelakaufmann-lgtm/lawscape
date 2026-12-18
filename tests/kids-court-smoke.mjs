// Optional local-only invitation is read from an ignored operator file.
// Live verification checks the closed gate without disclosing the code.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { freshState } from '../js/state.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const targets={
  local:new URL('../game.html',import.meta.url).href,
  solo:'https://joelakaufmann-lgtm.github.io/lawscape/game.html',
  firm:'https://lawscape.joelakaufmann.workers.dev/game',
  sandbox:'http://127.0.0.1:18938/game',
};
const target=process.argv[2]||'local',sandbox=target==='sandbox';
const privateRun=target==='local'||sandbox;
const code=privateRun?(await readFile(process.env.TESTER_FILE||'.lawscape-private/Kids-Court-Tester-Code.txt','utf8')).trim():null;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
try{
for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:width===390?'reduce':'no-preference',offline:target==='local'});
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('request',r=>{if(r.url().includes('/api/kids-court')||(code&&(r.url()+r.postData()).includes(code)))errors.push('Unexpected request');});
  page.on('websocket',s=>s.on('framesent',f=>{if(code&&String(f.payload).includes(code))errors.push('Unexpected frame');}));
  page.setDefaultTimeout(8000);
  const loc=selector=>page.locator(selector);
  const text=()=>loc('#panel-body').innerText();
  const press=name=>page.getByRole('button',{name,exact:true}).first().click();
  const shot=async key=>{
    const wide=await loc('#panel-body').evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.ok(wide<=1,key+' overflows by '+wide);
    if(process.env.KIDS_IMAGES)await page.screenshot({path:process.env.KIDS_IMAGES+'/'+target+'-'+width+'-'+key+'.png'});
  };
  if(sandbox){
    const base='http://127.0.0.1:18938';
    const query='dev_email=adult'+Date.now()+'@example.com';
    assert.equal((await (await fetch(base+'/health')).json()).justicesStub,true);
    const created=await page.request.post(base+'/api/account/act?'+query,{data:{clientId:'court-'+Date.now(),seq:1,action:{type:'create_character',name:'Court Tester'}}});
    assert.ok((await created.json()).ok);
    await page.goto(base+'/game?online=1&'+query);
    await page.waitForFunction(()=>window.LS?.inGame&&LS.online?.status==='online');
    for(const zone of ['hallway','lobby','street','district_court'])assert.equal(await page.evaluate(async id=>{await LS.enterZone(id);return LS.zone.id;},zone),zone);
  }else{
    const save={...freshState(),zone:'district_court',pos:{x:12,y:18},visited:['district_court']};
    save.clock.minute=570;
    await page.addInitScript(state=>{
      localStorage.setItem('lawscape_save_v2',JSON.stringify(state));
      localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true,voices:false}));
    },save);
    await page.goto(targets[target],{waitUntil:'domcontentloaded',timeout:60000});
    await loc('#btn-continue').click();
    await page.waitForFunction(()=>window.LS?.inGame&&LS.renderer.focusZone==='district_court');
  }
  const station=()=>loc('[data-station=kids_court]').click();
  const unlock=async key=>{
    await loc('.kids-court input[type=password]').fill(key);
    await loc('.kc-check input').check();
    await press('Unlock private visit');
  };
  await station();
  assert.ok(await page.getByRole('button',{name:'Unlock private visit'}).isDisabled());
  await shot('gate');
  await unlock('x'.repeat(43));
  await loc('.kids-court [role=status]').filter({hasText:'Check the invitation'}).waitFor();
  await press('Leave');
  if(privateRun){
    await station();await unlock(code);
    await press('Visit 1 · Meet the court');
    await shot('people');await press('Try four tools');await press('Finish tour');
    for(const story of ['Comet · Bike owner','At the library · Bystander']){
      await station();await unlock(code);await press('Visit 2 · Witness practice');await press(story);
      await press(story.startsWith('Comet')?'Take the stand':'Watch');
      await press('Take a break');assert.match(await text(),/We can wait/);await press('Resume');
      assert.equal(await loc('.kids-court :is(input,textarea)').count(),0);
      for(let i=1;i<=10;i++){
        assert.ok((await text()).includes(i+' of 10'));
        if(i===2){await page.waitForTimeout(width===1280?6800:200);await shot(story.startsWith('Comet')?'stand':'watch');}
        if(i===9){
          await press('Wait for the judge');assert.match(await text(),/Sustained/);await shot('ruling');
        }else if(story.startsWith('At'))await press('Watch how Juniper waits');
        else if(i===1)await press('I promise');
        else if(i===10){await press('I want to change something');await press('I’m finished');}
        else{
          if(i===6){await press('I don’t understand');assert.match(await text(),/Did you lock your bike/);}
          await press(i===3?'Pass':i===4?'I don’t know':'I answered off screen');
        }
        await press(i===10?'Step down':'Continue');
      }
      await press('Finish and clear');
    }
    await station();await unlock(code);await press('Visit 1 · Meet the court');await press('Stop for help');
    assert.equal(await loc('.kids-court button').count(),1);
    await loc('.kids-court button').click();
    await station();await unlock(code);await press('Visit 1 · Meet the court');await loc('#panel-close').click();
    await station();assert.ok(await loc('.kc-check input').isVisible());await press('Leave');
    assert.ok(!(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).includes(code));
  }
  await loc('[data-station=district_judge]').click();
  await loc('.jury-directory summary').click();
  await page.waitForFunction(()=>document.querySelectorAll('.jury-catalog article').length===100);
  await loc('.jury-directory input').fill('Suki Hart');
  assert.equal(await loc('.jury-catalog article').count(),1);
  await loc('.jury-directory summary').click();
  await press('Private practice');
  await press('Skip walk');await page.waitForTimeout(250);
  assert.equal(await loc('.jury-seats button').count(),11);
  await shot('panel');
  await press('Challenge for cause');assert.match(await text(),/ground was not established/);
  for(const id of ['direct','leading','ruling','seen','story','limit','defendant','attack','receipt','gap']){
    await loc('[data-move="'+id+'"]').click();
  }
  await press('Call scripted jury');
  for(let i=1;i<=9;i++){
    assert.ok((await text()).includes('Juror '+i+' of 9'));
    if(i===1)await shot('discussion');
    await press(i===9?'See finding':'Next juror');
  }
  assert.match(await text(),/Not proved · 9 of 9/);
  await loc('.jury-what-if input').first().check();
  assert.match(await text(),/Hypothetical · Not proved/);
  await loc('.jury-what-if input').last().check();
  assert.match(await text(),/Hypothetical · Proved/);await shot('finding');
  for(let i=0;i<3;i++){
    await loc('.jury-roll > details > summary').click();
    await loc('.jury-roll details details summary').filter({hasText:'Practice a late conflict'}).click();
    await press(i===2?'Simulate loss of quorum':'Simulate late disclosure');
    if(i<2)assert.equal(await loc('.jury-seats button').count(),10-i);
  }
  assert.match(await text(),/Panel incomplete/);
  await press('Adjourn');
  assert.deepEqual(errors,[]);
  console.log(target,width,'jury and '+(privateRun?'both private visits':'locked adult gate')+' passed');
  await page.close();
}
}finally{await browser.close();}
