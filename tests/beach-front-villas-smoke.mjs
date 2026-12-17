// Run after npm run build. A disposable offline save checks the complete purchase path.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {freshState} from '../js/state.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const game=new URL('../game.html',import.meta.url);
async function exercise(width){
  const p=await browser.newPage({offline:true,viewport:{width,height:844},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(14500);
  const save={...freshState(),zone:'street',pos:{x:120,y:5},gold:35000,visited:['street','apartment','newsroom','depot']};
  await p.addInitScript(save=>{
    if(!localStorage.getItem('lawscape_save_v2'))localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
    localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
  },save);
  const station=key=>p.locator('[data-station="'+key+'"]');
  const button=name=>p.locator('#panel').getByRole('button',{name,exact:true});
  const lot=async()=>{
    await p.waitForFunction(()=>LS.renderer.focusZone==='street');
    const point=await p.evaluate(()=>LS.renderer.worldToScreen(119,2));
    await p.mouse.click(point.x,point.y);
    await p.locator('.redacre-deed').waitFor();
  };
  const snap=async name=>{
    if(!process.env.LEDGER_IMAGES)return;
    await p.waitForTimeout(480);
    await p.screenshot({path:process.env.LEDGER_IMAGES+'/'+name+'-'+width+'.png'});
  };
  try{
    await p.goto(game.href);
    await p.locator('#btn-continue').click();
    await lot();
    await button('Buy Redacre for 10,000 gold').click();
    await button('Close deed').waitFor();
    assert.match(await p.locator('.redacre-deed').innerText(),/Beach Front Villas/);
    await button('Close deed').click();
    await p.evaluate(()=>LS.enterZone('depot'));
    await station('collectibles').click();
    await button('Buy Beach Front Villas for 25,000 gold').click();
    await p.waitForFunction(()=>LS.state.gold===0&&LS.state.upgrades.includes('mansion'));
    await p.locator('#panel-close').click();
    await p.evaluate(()=>LS.enterZone('street',{x:120,y:5}));
    await snap('redacre');
    await lot();
    await button('Enter Beach Front Villas').click();
    await station('pool').waitFor();
    assert.ok(await p.evaluate(()=>LS.zone.mansion&&!LS.zone.poolRoom&&!LS.zone.props.some(prop=>prop.type==='bookshelf')));
    await snap('mansion');
    await station('private_library').click();
    await p.locator('#panel:not(.hidden)').waitFor();
    await p.locator('#panel-close').click();
    await station('pool').click();
    await station('swim').waitFor();
    assert.ok(await p.evaluate(()=>LS.zone.poolRoom&&LS.zone.props.filter(prop=>prop.type==='poolbed').length===4));
    await snap('pool');
    await station('swim').click();
    await p.waitForFunction(()=>LS.player.tileX===7&&LS.player.tileY===4&&!LS.player.walking);
    await snap('swim');
    await station('dry_off').click();
    await p.waitForFunction(()=>LS.player.tileX===5&&LS.player.tileY===6&&!LS.player.walking);
    await p.reload();await p.locator('#btn-continue').click();
    await station('suite').click();
    await station('leave_mansion').click();
    await p.waitForFunction(()=>LS.zone.id==='street'&&!LS.state.poolRoom&&!LS.state.atMansion);
    await p.evaluate(()=>LS.enterZone('newsroom'));
    await station('press').waitFor();
    assert.equal(await p.evaluate(()=>LS.zone.portals.length),1);
    await snap('newsroom');
    assert.deepEqual(errors,[]);
    console.log('PASS purchase, reading desk, pool transition, swim, reload, suite, exit and newsroom',width);
  }catch(err){
    await snap('villa-failed');
    console.log(await p.evaluate(()=>({location:window.LS?.zone?.name,buttons:[...document.querySelectorAll('#station-tools button')].map(b=>b.innerText)})),errors);
    throw err;
  }finally{await p.close()}
}
try{for(const width of [1280,390])await exercise(width)}finally{await browser.close()}
