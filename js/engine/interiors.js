import { firmFloor } from '../data/firm.js';
import { CAMPUS } from '../data/campus.js';
import { windowLight } from './weather.js';
import { dusk, viewMinute, DAWN } from '../day.js';
import { texture, drawPaintings, prepareTextures, beginVisit } from './habitat.js';
import { HALL, drawShelfSigns } from '../world/reading-hall.js';

// The first three numbers locate world (0, 0) and the projection scale on
// the 1040 × 650 layout guides. Static furnishings in the artwork retain
// their normal collision and interaction definitions in the zone data.
const plans = {
  tailor: [520, 239, 1.2124, 'barbermirror benchv plant wardrobe'],
  depot: [478, 253, 1.3018, ''],
  office: [491, 219, 0.8983, 'caseboard cabinet filingstation'],
  associates: [457, 203, 0.7902, 'plant noticeboard wallclock readingtable coffeemachine'],
  sidebar: [491, 218, 0.9011, 'sidebarback plant floorlamp'],
  lobby: [478, 253, 1.3018, 'mailboxes elevator sconce plant floorlamp'],
  hallway: [389, 236, 1.3647, 'plant sconce'],
  apartment: [502, 239, 1.1531, 'plant'],
  lq_hq: [477, 235, 0.8954, 'plant'],
  datacenter: [472, 189, 0.7474, ''],
  widget: [470, 219, 0.7836, ''],
  corner_office: [482, 249, 1.1795, ''],
  linda_office: [500, 251, 1.239, 'plant'],
  conference_room: [485, 237, 1.1014, 'plant'],
  great_hall: [648, 235, 0.8026, 'sconce bronzedoors'],
  courtroom: [493, 196, 0.5589, 'drape marblecolumn'],
  district_court: [493, 177, 0.5605, 'bronzedoors'],
  steakhouse: [489, 220, 0.9691, 'grillpass sconce drape plant'],
  barbershop: [520, 239, 1.2124, 'barbermirror benchv plant'],
};

export const INTERIORS = {
  lq_lobby: {file:'lobby-vista', bounds:{x:-793*32/41.5,y:-272*32/41.5,w:1586*32/41.5,h:992*32/41.5}, fixtures:new Set()},
  law_library: {file:'readinghall', bounds:HALL, fixtures:new Set(['archive','study','catalogue','pearl'])},
};
for (const [id,[x,y,scale,fixtures]] of Object.entries(plans)) {
  INTERIORS[id] = {
    file:({steakhouse:'mothership',lq_hq:'observatory',barbershop:'barber'})[id] || 'room-'+id,
    bounds:{x:-x/scale, y:-y/scale, w:1040/scale, h:650/scale},
    fixtures:new Set(fixtures.split(' ').filter(Boolean)),
  };
}

// A wake-up scene can play before the next shared dawn. Keep that visual
// local to this player without moving the rest of the firm's clock.
let wakeUntil=0;
export function wakeAtSunrise(){wakeUntil=performance.now()+20000;}

// Two solid, bronze-edged marble bays flank the interior courtroom door.
// Keep the original stone surrounds, lamps and exterior wall to the left.
function hallPanels(ctx) {
  for(const [x,y,w] of [[1017,341,62],[1218,436,63]]){
    ctx.save();
    ctx.transform(1,.455,0,1,x,y);
    ctx.beginPath();
    ctx.moveTo(0,0);ctx.lineTo(0,-145);
    ctx.bezierCurveTo(0,-202,w,-202,w,-145);
    ctx.lineTo(w,0);ctx.closePath();
    const marble=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#57361f'],[.1,'#ae8056'],[.28,'#e5be8a'],[.63,'#d3a97a'],[.92,'#bc8850'],[1,'#644423']])marble.addColorStop(t,c);
    ctx.fillStyle=marble;ctx.fill();
    ctx.strokeStyle='#60381c';ctx.lineWidth=3;ctx.stroke();ctx.clip();
    ctx.strokeStyle='#6c431f';ctx.lineWidth=2;ctx.strokeRect(8,-144,w-16,136);
    ctx.strokeStyle='#ffe2a6';ctx.lineWidth=1.5;ctx.strokeRect(10,-142,w-20,132);
    ctx.translate(w/2,-163);
    for(const [r,c] of [[14,'#654121'],[12,'#f1ba60'],[10,'#805020']]){
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#ffdf8e';ctx.font='20px Georgia';ctx.textAlign='center';ctx.fillText('✦',0,7);
    ctx.restore();
  }
}

// Architectural cutaways are lit against black, fading out into Martian soil.
export function paintInterior(ctx,image,room) {
  const {x,y,w,h}=room.bounds;
  const morning=room===INTERIORS.apartment && (performance.now()<wakeUntil ||
    (viewMinute()>=DAWN && viewMinute()<DAWN+90));
  if(morning)image=texture('sunrise') || image;
  if(room===INTERIORS.depot){
    // Swap the shelving and launch pad window around the floor's centre.
    ctx.save();ctx.translate(2*x+w,0);ctx.scale(-1,1);ctx.drawImage(image,x,y,w,h);ctx.restore();
  }else ctx.drawImage(image,x,y,w,h);
  if(room===INTERIORS.office){
    // Embroidered reception seal, centred on the lobby rug.
    ctx.save();ctx.translate(x+.523*w,y+.579*h);ctx.scale(1,.49);
    ctx.fillStyle='#491917d6';ctx.strokeStyle='#dfae6a';
    for(const radius of [68,64,57]){
      ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);
      if(radius===68)ctx.fill();
      ctx.lineWidth=radius===64?2.5:1;ctx.stroke();
    }
    ctx.textAlign='center';ctx.fillStyle='#f6d39a';
    ctx.font='bold 38px Georgia';ctx.fillText('H&F',0,9);
    ctx.font='bold 11px Georgia';ctx.fillText('•   MARS   •',0,31);
    ctx.restore();
  }
  if(room===INTERIORS.district_court){
    // Extend the next unoccupied wood bay over the old painted standard.
    // Below the baseboard follow the floorboards in the opposite direction.
    ctx.save();ctx.translate(x,y);ctx.scale(w/1040,h/650);
    const copy=(points,dx,dy)=>{
      ctx.save();ctx.beginPath();
      points.forEach(([u,v])=>ctx.lineTo(u,v));ctx.closePath();ctx.clip();
      ctx.drawImage(image,dx,dy,1040,650);ctx.restore();
    };
    copy([[813,295],[849,313],[849,362],[813,344]],-30,-15);
    copy([[813,343],[849,361],[849,385],[813,367]],-34,-17);
    ctx.restore();
  }
  if(room===INTERIORS.great_hall){
    ctx.save();ctx.translate(x,y);ctx.scale(w/1586,h/992);hallPanels(ctx);ctx.restore();
  }
  if (room === INTERIORS.courtroom) {
    // Continue the existing drapery, brass rail and marble across the two
    // painted standards. The rail drops half a pixel per horizontal pixel.
    ctx.save();ctx.translate(x,y);ctx.scale(w/1586,h/992);
    for (const [left,top,offset] of [[913,304,31],[1188,446,-32]]) {
      ctx.drawImage(image,left+offset,top+offset/2,30,141,left,top,30,141);
    }
    ctx.restore();
  }
  if (room === INTERIORS.apartment) {
    // The right bay ends just above the wardrobe. Both dawn and night use
    // the same camera. Light the pictures along with the rest of the room.
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w/1586,h/992);
    drawPaintings(ctx, [[856,264,96,116],[1032,341,151,125],[1211,416,93,81]], .862, .38);
    ctx.restore();
  }
  if(room===INTERIORS.lobby){
    // Hang the central frame inside the upper wall panel, clear of the
    // Tudor lift indicator. Work in the painting's sloping wall plane.
    ctx.save();
    ctx.translate(x,y);ctx.scale(w/1586,h/992);
    ctx.transform(1,.455,0,1,912,263);
    ctx.beginPath();ctx.rect(0,-4,149,116);ctx.clip();
    const wall=ctx.createLinearGradient(0,0,149,0);
    wall.addColorStop(0,'#661b12');wall.addColorStop(.38,'#320709');wall.addColorStop(1,'#5b170f');
    ctx.fillStyle=wall;ctx.fillRect(0,-5,149,118);
    ctx.save();
    ctx.translate(0,-3);ctx.scale(1,.792);ctx.transform(1,-.455,0,1,-912,912*.455-263);
    ctx.beginPath();ctx.moveTo(912,259);ctx.lineTo(1061,327);ctx.lineTo(1061,435);ctx.lineTo(912,367);ctx.closePath();ctx.clip();
    ctx.drawImage(image,0,0,1586,992);
    ctx.restore();
    ctx.strokeStyle='#b47330';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(2,79);ctx.lineTo(146,79);ctx.stroke();
    ctx.fillStyle='#260e08';ctx.strokeStyle='#efbd67';ctx.lineWidth=1.25;
    ctx.beginPath();ctx.arc(39,112,14,Math.PI,2*Math.PI);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(39,112);ctx.lineTo(45,102);ctx.stroke();
    ctx.restore();
  }
  if(!morning&&dusk()){
    ctx.save();
    ctx.globalAlpha=.23*dusk();ctx.globalCompositeOperation='multiply';
    ctx.fillStyle='#1d2740';ctx.fillRect(x,y,w,h);
    ctx.restore();
  }
  // Local plate coordinates, independent of the zoom and camera position.
  if(!morning&&(room===INTERIORS.apartment||room===INTERIORS.conference_room||room===INTERIORS.widget)){
    ctx.save();
    ctx.translate(x,y);ctx.scale(w/1040,h/650);
    if(room===INTERIORS.apartment){
      ctx.beginPath();ctx.moveTo(242,296);
      ctx.lineTo(280,200);ctx.lineTo(430,128);ctx.lineTo(458,251);
      ctx.lineTo(254,346);ctx.closePath();ctx.clip();
      ctx.translate(242,128);windowLight(ctx,216,218);
    }else if(room===INTERIORS.conference_room){
      ctx.transform(1,-.5,0,1,254,176);
      windowLight(ctx,172,168);
    }else {
      for(const [u,v,dx,slope] of [[198,185,75,-.5],[290,139,74,-.5],[382,93,63,-.5],
        [513,78,102,.5],[636,138,96,.5],[753,197,96,.5]]){
        ctx.save();ctx.transform(1,slope,0,1,u,v);windowLight(ctx,dx,146,slope<0&&u===290);ctx.restore();
      }
    }
    ctx.restore();
  }
  if (room === INTERIORS.widget) widgetInlay(ctx);
  if(room===INTERIORS.law_library){
    ctx.save();ctx.translate(x,y);ctx.scale(.8,.8);
    drawShelfSigns(ctx);
    ctx.restore();
  }
  const margin=room.file==='readinghall' ? 9 : 0.035*h;
  for (const [u,v,dx,dy] of [[x,y,margin*2,0],[x+w,y,-margin*2,0],[x,y,0,margin],[x,y+h,0,-margin]]) {
    const fade=ctx.createLinearGradient(u,v,u+dx,v+dy);
    fade.addColorStop(0,'#030304');fade.addColorStop(1,'#03030400');
    ctx.fillStyle=fade;
    ctx.fillRect(u,v,dx || w,dy || h);
  }
}

// Inlaid below the walking plane, so the lobby remains open for visitors.
function widgetInlay(ctx) {
  ctx.save();
  ctx.translate(112,214);
  ctx.scale(1,.5);
  ctx.fillStyle='#0f3333cf';
  ctx.beginPath();ctx.arc(0,0,124,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffe2a3';
  for (const r of [115,120]) {
    ctx.lineWidth=r===115 ? 1.5 : 3;
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  }
  ctx.textAlign='center';ctx.fillStyle='#ffe6b4';
  ctx.font='bold 108px Georgia';ctx.fillText('W',0,20);
  ctx.font='bold 19px Georgia';ctx.fillText('WIDGET, INC.',0,64);
  ctx.restore();
}

const streetDetails=['district-wide','garden','orchard','dome-plants','kitchen-garden'];
// Warm only destinations that the player is about to use. The arrival
// sequence and hover time overlap the network and decode work.
function roomFiles(id){
  if(!CAMPUS[id])return [];
  const files=id==='street'?['ground','civic','market','orbital','east','port','widget',...streetDetails]
    : INTERIORS[id]?[INTERIORS[id].file]
    : ['floors','tropics',...CAMPUS[id].slice(3,5).map(part=>part?.slice(0,-1))];
  if(id==='great_hall')files.push('pillar');
  if(id==='apartment')files.push('sunrise','tudorbed');
  if(id==='hallway'||firmFloor(id))files.push('room-lobby');
  if(id==='lq_lobby')files.push('jamie-tso','raymond-sun');
  if(id==='defenders_lobby'||id==='supreme_chambers')files.push('chesterfield');
  return [...new Set(files.filter(Boolean))];
}
export function warmRoom(id){
  if(!globalThis.navigator?.connection?.saveData)prepareTextures(roomFiles(id));
}
export async function prepareRoom(id){
  const files=roomFiles(id);
  const required=firmFloor(id)?files:id==='street'?files.filter(f=>!streetDetails.includes(f))
    :INTERIORS[id]?[INTERIORS[id].file,...(id==='apartment'?['sunrise']:[])]:files;
  prepareTextures(files,undefined,true);
  let deadline;
  try{
    await Promise.race([prepareTextures(required),new Promise(resolve=>{deadline=setTimeout(resolve,3200);})]);
  }finally{clearTimeout(deadline);}
  return ()=>beginVisit(required);
}
