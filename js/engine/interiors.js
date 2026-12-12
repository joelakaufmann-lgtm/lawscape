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
  if (room === INTERIORS.widget) widgetInlay(ctx);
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
