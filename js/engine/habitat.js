import { windowLight } from './weather.js';
import { CAMPUS } from '../data/campus.js';
import { painting } from '../data/paintings.js';
import { homePaintings } from '../state.js';

// A single decode per texture, shared by door prefetch and first paint.
const art=new Map();
let deferred=new Set();
function load(name,assets){
  if(!art.has(name)){
    const image=new Image();
    const entry={image,ready:false};
    art.set(name,entry);
    image.decoding='async';
    entry.loaded=new Promise(resolve=>{
      image.onload=async()=>{
        try{await image.decode?.();}catch{/* The browser can still draw a loaded image. */}
        // This plate is only visible near the dome overview. Downsample once
        // before first use so the compositor needn't mipmap the full street.
        if((name==='district-wide' || name==='pillar') && globalThis.createImageBitmap){
          // Columns are drawn ten times at 46 × 136 in the Great Hall.
          const [resizeWidth,resizeHeight]=name==='pillar'?[184,552]:[2148,1056];
          try{entry.image=await createImageBitmap(image,{resizeWidth,resizeHeight,resizeQuality:'high'});}
          catch{/* The decoded image is a usable fallback on older browsers. */}
        }
        entry.ready=!!image.naturalWidth;
        resolve();
      };
      image.onerror=()=>{entry.failed=true;resolve();};
      image.src=assets?.[name+'.webp'] || 'assets/mars/'+name+'.webp';
    });
  }
  return art.get(name);
}
export function texture(name,assets){
  if(typeof Image==='undefined'||deferred.has(name))return null;
  const entry=load(name,assets);
  return entry.ready?entry.image:null;
}
export function prepareTextures(files,assets,retry=false){
  if(typeof Image==='undefined')return Promise.resolve([]);
  // Retry on a new visit, never in the draw or hover loop.
  if(retry)for(const file of files)if(art.get(file)?.failed)art.delete(file);
  const loading=files.map(file=>load(file,assets));
  return Promise.all(loading.map(entry=>entry.loaded));
}
// Only pin a late image to the fallback for this visit. A new visit can use it.
export function beginVisit(files){
  deferred=new Set(files.filter(file=>!art.get(file)?.ready));
}

// Each bay has a center and a maximum width and height on the wall plane.
// These are the same complete framed images the Depot and home panels use.
export function drawPaintings(ctx, bays, scale = 1, slope = 0) {
  const slots = homePaintings();
  for (let i = 0; i < bays.length; i++) {
    const work = painting(slots[i]);
    if (!work) continue;
    const img = texture('paintings/' + work.slug);
    if (!img) continue;
    const [x, y, w, h] = bays[i];
    const fit = Math.min(w / (img.width * scale), h / img.height);
    const width = img.width * fit, height = img.height * fit;
    ctx.save();
    ctx.transform(scale, slope, 0, 1, x, y);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#180601aa';
    ctx.fillRect(-width / 2 + 1, -height / 2 + 2, width, height);
    ctx.drawImage(img, -width / 2, -height / 2, width, height);
    ctx.restore();
  }
}

export function landscape(ctx, w, h) {
  const img = texture('ground');
  if (!img) return false;
  const scale = Math.max(w / img.width, h / img.height);
  const sw = img.width * scale, sh = img.height * scale;
  ctx.drawImage(img,(w-sw)*.5, Math.min(0,Math.max(h-sh, h*.45-sh*.4)), sw, sh);
  const vignette = ctx.createRadialGradient(w*.5,h*.48,0,w*.5,h*.48,Math.max(w,h)*.62);
  vignette.addColorStop(0,'#3b150342'); vignette.addColorStop(.64,'#120b0caa'); vignette.addColorStop(1,'#07080dfc');
  ctx.fillStyle = vignette; ctx.fillRect(0,0,w,h);
  return true;
}

// US and international collections occupy opposite walls of the library.
// Mapping the plates onto upright surfaces preserves the ground projection.
function panel(ctx, name, width, height, mirror) {
  const sheet = texture(name.slice(0,-1));
  if (!sheet) return;
  const x = Number(name.at(-1))%2, y = Number(name.at(-1))>>1;
  const sw = sheet.width/2, sh = name.startsWith('widgetoffice') ? sheet.height : sheet.height/2;
  const bays = Math.max(1,Math.round(width/height/1.85));
  for (let i=0;i<bays;i++) {
    ctx.save();
    const reverse = mirror !== !!(i%2);
    ctx.translate((i + Number(reverse))*width/bays,0);
    if (reverse) ctx.scale(-1,1);
    ctx.drawImage(sheet,x*sw+8,y*sh+15,sw-16,sh-30,0,-height,width/bays+.3,height);
    ctx.restore();
  }
}
function rail(ctx, width, y, accent) {
  const rim = ctx.createLinearGradient(0,y,0,y+10);
  for(const [k,c] of [[0,'#1e1614'],[.25,'#a16d42'],[.42,accent],[.6,'#533521'],[1,'#150f0e']]) rim.addColorStop(k,c);
  ctx.fillStyle=rim;ctx.fillRect(0,y,width,10);
}
export function elevation(ctx,zone) {
  const info = CAMPUS[zone.id];
  if (!info?.[3]) return false;
  const [, , ,left,right,H] = info;
  const l = texture(left.slice(0,-1)), r = texture(right.slice(0,-1));
  if (!l || !r) return false;
  const accent = zone.id.startsWith('lq_') ? '#94ffd1' : zone.id==='datacenter' ? '#91d6ff' : '#ffd69c';
  for (const side of [-1,1]) {
    const length = ((side===1 ? zone.w : zone.h)-1)*32;
    ctx.save(); ctx.transform(side,.5,0,1,0,16);
    if((zone.id==='lq_conference' && side<0) || (zone.id==='lq_regulatory' && side>0)){
      ctx.fillStyle='#091f1e';ctx.fillRect(0,-H,length,H);
    }else if(zone.id==='law_school'){
      const plaster=ctx.createLinearGradient(0,-H,0,0);
      plaster.addColorStop(0,'#9d9183');plaster.addColorStop(.6,'#d3c8ae');plaster.addColorStop(1,'#a7967c');
      ctx.fillStyle=plaster;ctx.fillRect(0,-H,length,H);
      ctx.fillStyle='#4c3023';ctx.fillRect(0,-35,length,35);
    }else panel(ctx,side===1 ? right : left,length,H,side<0);
    if (zone.id === 'apartment' && side === 1) {
      drawPaintings(ctx, [[43,-105,54,62],[144,-105,90,67],[245,-112,54,48]]);
    }
    if(zone.id.startsWith('widget')||zone.id==='jail'||(side>0&&zone.id==='registry')){
      ctx.save();ctx.translate(0,-H);
      windowLight(ctx,length,H,side<0);
      ctx.restore();
    }
    const fade=ctx.createLinearGradient(0,0,0,-H);
    fade.addColorStop(0,'#100a09c9');fade.addColorStop(.43,'#140b091e');fade.addColorStop(.82,'#0000');fade.addColorStop(1,'#0c080754');
    ctx.fillStyle=fade;ctx.fillRect(0,-H,length,H);
    // Deep reveals, structural ties and downlights along the cut edge.
    rail(ctx,length,-H-4,accent); rail(ctx,length,-9,accent);
    for(const x of [0,length-9]){
      const g=ctx.createLinearGradient(x,0,x+10,0);
      g.addColorStop(0,'#201713');g.addColorStop(.34,'#986442');g.addColorStop(.42,accent);
      g.addColorStop(.51,'#825431');g.addColorStop(1,'#180e0c');
      ctx.fillStyle=g; ctx.fillRect(x,-H,10,H+1);
    }
    ctx.fillStyle='#161717'; ctx.fillRect(length,-H-5,5,H+7);
    ctx.fillStyle=accent;ctx.fillRect(length+1,-H+11,1.2,H-20);
    ctx.save();ctx.transform(1,0,-1,1,0,-H-3);
    ctx.fillStyle='#302324';ctx.fillRect(0,-7,length,7);
    ctx.fillStyle='#b48354';ctx.fillRect(0,-7,length,1.5);
    ctx.restore();
    const count = Math.ceil(length/94);
    for(let k=0;k<count;k++){
      const x=(k+.5)*length/count;
      ctx.fillStyle=accent;ctx.fillRect(x-6,-H+6,12,2);
      const wash=ctx.createRadialGradient(x,-H+6,0,x,-H+6,42);
      wash.addColorStop(0,accent+'59');wash.addColorStop(1,accent+'00');
      ctx.fillStyle=wash;ctx.fillRect(x-38,-H+7,76,45);
    }
    ctx.restore();
  }
  return true;
}

// The same 64 x 32 coordinate system as collision, input and the room server.
export function flooring(ctx,zone) {
  const sheet=texture('floors');
  if(!sheet) return;
  const sw=sheet.width/2, sh=sheet.height/2;
  const w=(zone.w-1)*32,h=(zone.h-1)*32;
  ctx.save();ctx.transform(1,.5,-1,.5,0,16);
  const dark=zone.id==='lq_hq'||zone.id==='lq_lab'||zone.id==='lq_regulatory'||zone.id==='sidebar';
  for(let y=1;y<zone.h;y++){
    for(let x=1;x<zone.w;x++){
      const ch=zone.tile(x,y);
      if (ch==='x'||ch==='t') continue;
      const material=ch==='r'?3:dark||ch==='f'||ch==='M'?2:ch==='m'||ch==='#'?1:0;
      const s=material===3?7:11;
      const u=(x-1)*32,v=(y-1)*32;
      ctx.globalAlpha=material===3?.77:ch==='f'&&!dark?.34:.95;
      ctx.drawImage(sheet,(material%2)*sw+6+((x-1)%s)*(sw-12)/s,(material>>1)*sh+6+((y-1)%s)*(sh-12)/s,
        (sw-12)/s,(sh-12)/s,u,v,32.65,32.65);
      if (material===1||material===2){
        ctx.fillStyle='#00000022';ctx.fillRect(u,v,32,.65);ctx.fillRect(u,v,.65,32);
      }
      if(material===3) {
        ctx.fillStyle='#d3ac68';
        if (x===1 || zone.tile(x-1,y)!=='r') ctx.fillRect(u+2,v,1.5,32);
        if (y===1 || zone.tile(x,y-1)!=='r') ctx.fillRect(u,v+2,32,1.5);
        if (x===zone.w-1 || zone.tile(x+1,y)!=='r') ctx.fillRect(u+29,v,1.5,32);
        if (y===zone.h-1 || zone.tile(x,y+1)!=='r') ctx.fillRect(u,v+29,32,1.5);
      }
    }
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle=zone.id.startsWith('lq_')?'#86efb9':'#cf9359';ctx.lineWidth=1.5;ctx.strokeRect(5,5,w-10,h-10);
  ctx.strokeStyle='#2418109e';ctx.strokeRect(8,8,w-16,h-16);
  // Raking sunlight interrupted by mullions. Confine it to the floor.
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  const light=ctx.createLinearGradient(0,0,0,h);
  light.addColorStop(0, dark ? '#71ffda37':'#ffdb994c');light.addColorStop(1,'#ffb55b00');
  ctx.transform(1,0,-.35,1,w*.24,0);
  ctx.fillStyle=light;
  for(let x=0;x<w;x+=w*.18) ctx.fillRect(x,0,w*.16,h);
  ctx.restore();
}

// At normal zoom, frame the architecture whenever there is enough room.
// Otherwise follow the attorney, keeping the near aisle in view.
export function frameInterior(renderer, zone, w, h, room) {
  const height=zone.wallHeight||CAMPUS[zone.id]?.[5];
  if (!height) return;
  const hall = zone.id==='law_library';
  const art = room?.bounds;
  const trim = art && !hall ? art.h*.021 : 0;
  const x0=art ? art.x : -(zone.h-1)*32-12, x1=art ? art.x+art.w : (zone.w-1)*32+12;
  const y0=art ? art.y+trim : -height, y1=art ? art.y+art.h-trim : (zone.w+zone.h)*16+20;
  const chambers = zone.id === 'judges_chambers';
  // On short landscape phones the seven controls share a single row.
  const compact = chambers && w>=480 && w<=730 && h<=500;
  const inset = renderer.directory ? 0 : compact ? 132 : Math.min(h*.22,w<740?130:76);
  const bay = zone.mansion || zone.id==='registry';
  const stations = chambers || bay || ['law_library','lq_lobby','lq_hq','lq_lab','lq_conference','lq_regulatory','newsroom','barbershop','linda_office','sidebar','tailor','depot','widget','conference_room'].includes(zone.id);
  const bottom = renderer.directory ? 0 : compact ? 55 : w<740 ? (stations ? 122:84) : stations ? 48:10;
  const fit=Math.max(.1,Math.min((w-24)/(x1-x0), (h-inset-bottom-18)/(y1-y0)));
  // Fit the entrance and all five District visitors together on narrow phones.
  const floorWidth = chambers ? 408 : bay ? x1-x0 : zone.id==='lq_lab'||zone.id==='lq_conference'||zone.id==='lq_regulatory' ? 596 : 0;
  const floorMin = compact ? Math.max(.45,Math.min(.85,(h-inset-bottom)/226))
    : floorWidth ? Math.min(.85,(w-24)/floorWidth) : .85;
  // On a phone, leave room for the full right wall and the attorney at
  // the apartment door. At higher zoom the camera follows the player.
  const apartment = art && zone.id === 'apartment';
  const minimum = apartment ? Math.min(.76, w / 574) : .76;
  const normal=zone.id==='lq_lobby' ? Math.min(1.88,(w-16)/592,(h-inset-bottom-8)/712)
    : art ? Math.max(minimum,Math.min(1.88,fit))
    : Math.max(floorMin,Math.min(1.44,fit*.95));
  const overview=Math.min(normal,fit,1);
  const scale=renderer.directory ? fit
    : renderer.zoom<1 ? overview+(normal-overview)*(renderer.zoom-.6)/.4 : renderer.zoom*normal;
  renderer.viewScale=scale;
  const center=(start,end,size,focus)=>size/2-Math.max(Math.min(focus,end-size/2),start+size/2);
  const vw=w/scale,vh=(h-inset-bottom)/scale;
  const focusX = (apartment || chambers) && renderer.zoom <= 1
    ? renderer.focus.x + Math.max(0,Math.min((chambers ? .36 : .22)*vw,320-vw/2-renderer.focus.x))
    : renderer.focus.x;
  const focusY = renderer.focus.y - (compact ? 8 : chambers ? 38 : 74);
  renderer.cam.x= x1-x0<vw ? (vw-x0-x1)/2 : center(x0,x1,vw,focusX);
  renderer.cam.y=inset/scale+(y1-y0<vh?(vh-y0-y1)/2:center(y0,y1,vh,focusY));
}
