// Standalone local test. Run with PLAYWRIGHT_PATH and CHROME_PATH as needed.
// --firm needs a disposable local Worker with the synthetic REGISTRY_ADMIN_EMAIL below.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {LIBRARY_FLAGS,WINDOW_FLAGS} from '../js/data/court-flags.js';
import {freshState} from '../js/state.js';
import {ZONES} from '../js/world/zones.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const errors=[];
const base='http://127.0.0.1:'+Number(process.env.HALL_PORT||8796);
const snap=(page,name)=>process.env.LEDGER_IMAGES?page.screenshot({path:process.env.LEDGER_IMAGES+'/'+name+'-'+page.viewportSize().width+'.png'}):null;
const button=(page,name)=>page.locator('#panel').getByRole('button',{name,exact:true}).click();
async function open(width,live){
  const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',offline:!live});
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(9000);
  if(!live){
    const images=new Set();
    p.on('requestfinished',request=>{
      const code=request.url().match(/\/flags\/([A-Z-]+)\.png$/)?.[1];
      if(code)images.add(code);
    });
    const save={...freshState(),zone:'registry',pos:ZONES.registry.spawn,visited:['registry']};
    await p.addInitScript(s=>{localStorage.setItem('lawscape_save_v2',JSON.stringify(s));localStorage.setItem('lawscape_prefs_v1','{"muted":true}')},save);
    await p.goto(new URL('../game.html',import.meta.url).href);
    await p.locator('#btn-continue').click();
    await p.waitForFunction(()=>window.LS?.inGame&&LS.renderer.focusZone==='registry');
    for(let i=0;images.size<13&&i<50;i++)await p.waitForTimeout(100);
    await p.waitForTimeout(450);
    await snap(p,'registry');
    assert.deepEqual(images,new Set([...LIBRARY_FLAGS,...WINDOW_FLAGS]));
  }else{
    const email='ledger'+Date.now()+'@example.com';
    const post=async (who,action,route='registry')=>{
      const result=await p.request.post(base+'/api/'+route+'?dev_email='+who,{headers:{Origin:base},data:action});
      const data=await result.json();assert.ok(data.ok,data.message);return data;
    };
    await post(email,{clientId:'bar-check',seq:1,action:{type:'create_character',name:'Synthetic Counsel'}},'account/act');
    const request=await post(email,{op:'submit_license',name:'Synthetic Counsel',area:'British Columbia',reference:'test-71332',consent:true});
    await post('bar-review@example.com',{op:'decide',id:request.licenses[0].id,decision:'approved',eligible:true,contactVerified:true});
    await p.goto(base+'/game?online=1&dev_email='+email);
    await p.waitForFunction(()=>window.LS?.inGame&&LS.online?.status==='online');
    for(const z of ['hallway','lobby','street','registry'])await p.evaluate(zone=>LS.enterZone(zone),z);
    await p.waitForFunction(()=>LS.renderer.focusZone==='registry'&&LS.online.room.visitorAreas?.length===0);
  }
  await p.locator('[data-station=visitor_ledger]').click();
  await p.locator('.visitor-sheet').waitFor();
  if(!live){
    await p.waitForFunction(()=>[...document.querySelectorAll('.visitor-sheet img')].every(i=>i.naturalWidth>0));
    assert.deepEqual(await p.locator('.visitor-sheet li span').allTextContents(),['California','Nevada','New York','Washington','Ohio']);
    assert.match(await p.locator('.visitor-sheet h4').innerText(),/4 players/);
    assert.doesNotMatch(await p.locator('.visitor-sheet').innerText(),/@|Canada|British Columbia|Hong Kong|Ontario/);
    assert.equal(await p.locator('.visitor-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await snap(p,'visitor-ledger');
    await button(p,'Attorney registry');
    await button(p,'Visitor ledger');
    assert.equal(await p.locator('.visitor-sheet li').count(),5);
  }else{
    assert.equal(await p.locator('.visitor-sheet li').count(),5);
    await button(p,'Signed visits');
    await p.locator('.visitor-sheet').getByText(/No visiting/).waitFor();
    await button(p,'Manage my entry');
    await button(p,'Sign the visitor ledger');
    await button(p,'Share jurisdiction only');
    await p.locator('.visitor-sheet li').getByText('British Columbia').waitFor();
    assert.doesNotMatch(await p.locator('.visitor-sheet').innerText(),/Synthetic|test-|@/);
    await p.waitForFunction(()=>LS.online.room.visitorAreas.join(',')==='British Columbia');
    await button(p,'Manage my entry');
    await button(p,'Remove my ledger entry');
    await p.waitForFunction(()=>LS.online.room.visitorAreas.length===0);
    await button(p,'Visitor ledger');
    assert.equal(await p.locator('.visitor-sheet li').count(),5);
    await button(p,'Signed visits');
    await p.locator('.visitor-sheet').getByText(/No visiting/).waitFor();
  }
  console.log('PASS',live?'firm ledger sign, flag and removal':'file preview',width);
  await p.close();
}
try{
  for(const width of [1280,390])await open(width,process.argv.includes('--firm'));
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
