// Optional two-player check. Run against an isolated local wrangler dev firm
// with DEV_IDENTITY_EMAIL enabled and no other players in the courtroom.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const port = Number(process.env.REHEARSAL_PORT || 8787);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
const base = 'http://127.0.0.1:' + port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});

const marker='sample-private-response-74001';
const errors=[], network=[], accounts=[];
async function player(name) {
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1320,height:880}});
  page.setDefaultTimeout(12500);
  const email=name.replaceAll(' ','')+'-'+Date.now()+'@example.com';
  const query='dev_email='+encodeURIComponent(email);
  accounts.push(query);
  const res=await page.request.post(base+'/api/account/act?'+query,{data:{clientId:'oral-'+Date.now(),seq:1,action:{type:'create_character',name}}});
  assert.equal(res.status(),200);
  assert.ok((await res.json()).ok);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>network.push(req.url()+' '+req.postData()));
  page.on('websocket',ws=>{for(const type of ['framesent','framereceived'])ws.on(type,frame=>network.push(String(frame.payload)))});
  await page.goto(base+'/game?online=1&'+query);
  await page.waitForFunction(()=>window.LS?.inGame&&window.LS.online?.status==='online');
  for(const zone of ['hallway','lobby','street','great_hall']){
    const actual=await page.evaluate(async zone=>{await window.LS.enterZone(zone);return window.LS.zone.id},zone);
    assert.equal(actual,zone);
  }
  console.log(name,'arrived at desk');
  return page;
}
const hearing=page=>page.evaluate(()=>window.LS.online.room.hearing);
const desk=page=>page.locator('[data-station=court_information]').click();
const start=page=>page.locator('dialog.argument [data-start]').click();
const open=page=>page.frameLocator('.arg-rehearsal iframe');
const close=async page=>{
  await page.locator('[data-back-desk]').click();
  await open(page).locator('#leave').click();
  await page.locator('.arg-rehearsal').waitFor({state:'detached'});
};
const submit=async page=>{
  const frame=open(page);
  await frame.locator('#answer').fill('The record is complete. '+marker);
  await frame.locator('#send').click();
  await frame.locator('#continue').click();
  await frame.locator('[data-robot="scj-110"]').first().waitFor();
};
try {
 const a=await player('Test Counsel'), b=await player('Test Witness');
 await desk(a);await desk(b);
 await a.locator('[data-rehearse]').click();await submit(a);
 assert.ok(!await hearing(a));
 await start(b);await b.waitForFunction(()=>window.LS.online.room.hearing?.seats.length===1);
 const started=(await hearing(b)).startedAt;
 await a.waitForFunction(()=>window.LS.online.room.hearing?.seats.length===1);
 assert.ok((await open(a).locator('.quote').innerText()).includes('legal issue'));
 await close(a);
 assert.equal((await hearing(a)).seats.length,1);
 assert.equal(await a.evaluate(()=>window.LS.zone.id),'great_hall');
 assert.equal((await hearing(b)).startedAt,started);
 console.log('Desk rehearsal remained private. Existing gallery continued alone.');
 await a.locator('.arg-offer [data-close]').click();
 await b.locator('[data-leave]').click();
 await b.waitForFunction(()=>window.LS.zone.id==='great_hall'&&!window.LS.online.room.hearing);
 await a.evaluate(()=>window.LS.enterZone('courtroom',{x:12,y:6}));
 await a.keyboard.press('e');
 await a.getByRole('button',{name:'Take the lectern',exact:true}).click();
 await submit(a);
 await desk(b);await start(b);
 await b.waitForFunction(()=>window.LS.online.room.hearing?.seats.length===2);
 const second=(await hearing(b)).startedAt;
 await a.waitForFunction(()=>window.LS.online.room.hearing?.seats.length===2);
 assert.ok(await open(a).locator('#answer').isVisible());
 await close(a);await a.locator('.arg-playing').waitFor();
 assert.equal((await hearing(a)).startedAt,second);
 assert.equal((await hearing(b)).startedAt,second);
 console.log('Lectern rehearsal survived a new hearing. Both gallery clocks matched on exit.');
 for(const query of accounts){
   const reply=await a.request.get(base+'/api/account/state?'+query);
   assert.equal(reply.status(),200);
   assert.ok(!(await reply.text()).includes(marker));
 }
 assert.ok(network.every(r=>!r.includes(marker)));
 assert.ok(!network.some(r=>r.includes('/api/ask-justice')));
 assert.deepEqual(errors,[]);
 await Promise.all([a,b].map(async page=>{
   await page.locator('[data-leave]').click();
   await page.waitForFunction(()=>window.LS.zone.id==='great_hall');
 }));
 console.log('No draft or answer in HTTP requests, room messages or account data.');
} finally {await browser.close()}
