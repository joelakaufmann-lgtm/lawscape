// Play each office email with a disposable solo save, locally or on a published site.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { freshState } from '../js/state.js';
import { ZONES } from '../js/world/zones.js';
import { ETHICS_ATLAS } from '../js/data/ethics-atlas.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const target = process.argv[2] || new URL('../dist/game.html',import.meta.url).href;
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio']});
const notice = 'Pending independent legal review';
try {
  for (const width of [1280,390]) {
    const p = await browser.newPage({viewport:{width,height:850},offline:target.startsWith('file:'),reducedMotion:'reduce'});
    const errors = [];
    p.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
    p.setDefaultTimeout(12000);
    await p.addInitScript(save=>{
      localStorage.setItem('lawscape_save_v2',JSON.stringify(save));
      localStorage.setItem('lawscape_prefs_v1',JSON.stringify({muted:true}));
    },{...freshState(),zone:'office',pos:ZONES.office.spawn});
    await p.goto(target,{waitUntil:'domcontentloaded',timeout:55000});
    await p.click('#btn-continue');
    await p.waitForFunction(()=>window.LS?.inGame && !LS.online && LS.zone?.id==='office');
    await p.click('#btn-mail');
    assert.equal(await p.inputValue('#email-pack'),'intro');
    const record = ()=>p.evaluate(()=>{
      const {gold,ethics,casesDone,seen,billableStudyMs,packCorrect,streak}=LS.state;
      return {gold,ethics,casesDone,seen,billableStudyMs,packCorrect,streak};
    });
    const before = await record();
    const places = width===1280 ? ETHICS_ATLAS.places.map(p=>p.code) : ['mp','ca','hi','dc'];
    for (const code of places) {
      await p.selectOption('#email-pack',code);
      const row = i=>'[data-scenario="'+code+'_office_'+i+'"]';
      await p.waitForSelector(row(1));
      assert.equal(await p.locator('[data-scenario*="_office_"]').count(),3);
      for (let i=1;i<=3;i++) {
        await p.click(row(i));
        assert.equal(await p.innerText('#email-review'),notice);
        assert.ok(await p.isVisible('#email-review'));
        assert.equal(await p.locator('.email-choice').count(),3);
        assert.equal(await p.evaluate(()=>LS.billableStudyActive()),false);
        await p.locator('.email-choice').nth(i-1).click();
        assert.ok((await p.innerText('#email-delta')).includes(notice));
        assert.doesNotMatch(await p.innerText('#email-result'),/undefined|null/);
        assert.equal(await p.locator('.scenario-source a').count(),3);
        assert.ok(await p.locator('#email-body').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await p.click('#email-continue');
        assert.equal(await p.locator(row(i)).count(),0);
      }
      if (code==='ca' || code==='mp') {
        await p.click(code==='ca'?'#office-replay':'#mail-new-round');
        assert.equal(await p.locator('[data-scenario*="_office_"]').count(),3);
      }
    }
    assert.deepEqual(await record(),before);
    await p.click('#email-close');
    await p.evaluate(()=>LS.enterZone('law_library'));
    await p.click('[data-station=us_atlas]');
    await p.click('#places [data-study="dc"]');
    assert.equal(await p.locator('#study-pack option').count(),56);
    await p.selectOption('#study-pack','pr');
    assert.equal(await p.locator('#study-case option').count(),3);
    assert.equal(await p.inputValue('#study-case'),'pr_office_1');
    await p.click('[data-answer="0"]');
    assert.ok((await p.innerText('#feedback')).includes(notice));
    assert.deepEqual(errors,[]);
    console.log(target,width,places.length*3,'replies passed with notices, source links, unchanged scores and library navigation');
    await p.close();
  }
} finally { await browser.close(); }
