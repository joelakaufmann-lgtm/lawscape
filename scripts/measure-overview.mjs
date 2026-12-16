// Run against npm start with a local Playwright installation, or point
// PLAYWRIGHT_PATH at it. Set CHROME_PATH to test a particular Chrome build.
// Example: node scripts/measure-overview.mjs 20
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const runs=Number(process.argv[2]||1);
if(!Number.isSafeInteger(runs)||runs<1)throw Error('Use a positive run count.');
const url=new URL('/game.html','http://127.0.0.1:'+(process.env.PORT||8000));
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||undefined,
  args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'],
});

try{
  for(let run=1;run<=runs;run++){
    for(const [width,height] of [[1360,768],[390,844]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference'});
      try{
        await page.route('**/*',route=>{
          const target=new URL(route.request().url());
          return target.origin===url.origin&&route.request().method()==='GET'&&!target.pathname.startsWith('/api/')
            ?route.continue():route.abort();
        });
        await page.goto(url.href,{waitUntil:'domcontentloaded'});
        await page.locator('#btn-new').click();
        await page.locator('#c-name').fill('Sky Moore');
        await page.locator('#btn-start').click();
        await page.waitForFunction(()=>window.LS?.inGame);
        await page.waitForTimeout(620);
        await page.evaluate(()=>LS.enterZone('street'));
        await page.waitForFunction(()=>LS.zone.id==='street');
        await page.waitForTimeout(300);
        await page.evaluate(()=>LS.renderer.setZoom(.8));
        await page.waitForTimeout(1400);
        const sample=await page.evaluate(async()=>{
          const r=LS.renderer,draw=r.render;
          let last=0,frames=[];
          r.render=function(...args){
            const t=performance.now();
            if(last)frames.push(t-last);
            last=t;
            return draw.apply(this,args);
          };
          async function pull(level){
            frames=[];
            r.setZoom(level);
            await new Promise(resolve=>setTimeout(resolve,700));
            frames.sort((a,b)=>a-b);
            if(!frames.length)throw Error('No frames observed.');
            return {frames:frames.length,p95Ms:+frames[Math.floor(frames.length*.95)].toFixed(1),maxMs:+frames.at(-1).toFixed(1)};
          }
          const cold=await pull(.6);
          await pull(.8);
          const warm=await pull(.6);
          return {cold,warm};
        });
        console.log(JSON.stringify({run,width,height,...sample}));
      }finally{await page.close();}
    }
  }
}finally{await browser.close();}
