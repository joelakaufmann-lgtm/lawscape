import { windowLight } from './weather.js';
import { dusk } from '../day.js';
import { HALL } from '../world/reading-hall.js';

// The first three numbers locate world (0, 0) and the projection scale on
// the 1040 × 650 layout guides. Static furnishings in the artwork retain
// their normal collision and interaction definitions in the zone data.
const plans = {
  tailor: [520, 239, 1.2124, 'barbermirror benchv plant'],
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
  corner_office: [482, 249, 1.1795, 'barcart'],
  linda_office: [500, 251, 1.239, 'bookshelf plant'],
  conference_room: [485, 237, 1.1014, 'plant'],
  great_hall: [648, 235, 0.8026, 'sconce bronzedoors'],
  courtroom: [493, 196, 0.5589, 'drape marblecolumn flag'],
  district_court: [493, 177, 0.5605, 'bronzedoors flag'],
  steakhouse: [489, 220, 0.9691, 'grillpass sconce drape plant'],
  barbershop: [520, 239, 1.2124, 'barbermirror benchv plant'],
};

export const INTERIORS = {
  lq_lobby: {file:'lobby-architecture', bounds:{x:-793*32/41.5,y:-272*32/41.5,w:1586*32/41.5,h:992*32/41.5}, fixtures:new Set()},
  law_library: {file:'readinghall', bounds:HALL, fixtures:new Set(['archive','study','catalogue','pearl'])},
};
for (const [id,[x,y,scale,fixtures]] of Object.entries(plans)) {
  INTERIORS[id] = {
    file:id==='steakhouse'?'mothership':'room-'+id,
    bounds:{x:-x/scale, y:-y/scale, w:1040/scale, h:650/scale},
    fixtures:new Set(fixtures.split(' ').filter(Boolean)),
  };
}

// Architectural cutaways are lit against black, fading out into Martian soil.
export function paintInterior(ctx,image,room) {
  const {x,y,w,h}=room.bounds;
  ctx.drawImage(image,x,y,w,h);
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
  if(dusk()){
    ctx.save();
    ctx.globalAlpha=.23*dusk();ctx.globalCompositeOperation='multiply';
    ctx.fillStyle='#1d2740';ctx.fillRect(x,y,w,h);
    ctx.restore();
  }
  // Local plate coordinates, independent of the zoom and camera position.
  if(room===INTERIORS.apartment||room===INTERIORS.conference_room||room===INTERIORS.widget){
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
    ctx.save();ctx.translate(x+414*.8,y+399*.8);ctx.transform(.8,-.4,0,.8,0,0);
    ctx.textAlign='center';ctx.font='bold 20px Georgia';
    for(const [i,name] of ['Treatise','My library report'].entries()){
      const v=i*41;
      const g=ctx.createLinearGradient(0,v,0,v+40);
      g.addColorStop(0,'#ffefb9');g.addColorStop(.6,'#dcad5f');g.addColorStop(1,'#99612d');
      ctx.fillStyle='#41231a';ctx.fillRect(-4,v-3,228,46);
      ctx.fillStyle=g;ctx.fillRect(0,v,220,38);
      ctx.strokeStyle='#916130';ctx.strokeRect(3,v+3,214,32);
      ctx.fillStyle='#35170a';ctx.fillText(name,110,v+26);
    }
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
