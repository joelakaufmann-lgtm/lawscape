import { gridToScreen } from '../engine/iso.js';

// In the plane of a portal, one pixel along the road moves a point one
// pixel right and one down. Vertical distances are still world pixels.
function portalPlane(ctx, road, west) {
  const gate = gridToScreen(west ? road.westGate : road.eastGate, road.mid);
  ctx.save();
  ctx.transform(1, -0.5, 0, 1, gate.x, gate.y);
}

function panel(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x,y] of points) ctx.lineTo(x,y);
  ctx.closePath();
  ctx.fill();
}

// Mask the moving vehicle against the near retaining wall. At the west end
// the roof and jamb also frame the car before it has cleared the opening.
export function clipToRamp(ctx, road, west) {
  const gate = gridToScreen(west ? road.westGate : road.eastGate, road.mid);
  const top = road.depth - 44;
  const outline = west
    ? [[-33,0],[-33,top+10],[-23,top],[23,top],[33,top+10],[220,top+10],[220,253]]
    : [[-220,-187],[-220,-280],[120,-280],[120,153]];
  ctx.beginPath();
  for (const [x,y] of outline) ctx.lineTo(gate.x+x, gate.y+y-x/2);
  ctx.clip();
}

// An open cut with a retaining wall and inset amber lamps at street level.
export function drawRamp(ctx, road, west) {
  portalPlane(ctx, road, west);
  const run = (west ? 1 : -1) * road.ramp * 32;
  const point = (u, v, drop = 0) => [u+v, u+drop];
  const shade = ctx.createLinearGradient(0, road.depth, 0, run);
  shade.addColorStop(0, '#07101b'); shade.addColorStop(0.5, '#232f3b'); shade.addColorStop(1, '#3a424a');
  ctx.save();
  // Clip the road below the lip of the near wall.
  ctx.beginPath();
  ctx.moveTo(-200,-250); ctx.lineTo(200,-250); ctx.lineTo(200,234); ctx.lineTo(-200,-166);
  ctx.clip();
  panel(ctx,[point(0,34), point(run,34), point(0,34,road.depth)],'#141e27');
  for (const fraction of [0.05, 0.28, 0.51, 0.74]) {
    const u = run*fraction;
    const h = road.depth*(1-fraction);
    panel(ctx,[point(u,34),point(u+2,34),point(u+2,34,h),point(u,34,h)],'#52646b');
  }
  panel(ctx,[point(0,-34,road.depth),point(0,34,road.depth),point(run,34),point(run,-34)],shade);
  for (let i=0; i<5; i++) {
    const u = run*i/5, v = run*(i+0.6)/5;
    const stripe = (x, side) => point(x, side, road.depth*(1-x/run));
    panel(ctx,[stripe(u,-1),stripe(v,-1),stripe(v,1),stripe(u,1)],'#dfbc73');
  }
  ctx.restore();
  for (const side of [-1,1]) {
    const v = side*35;
    panel(ctx,[point(0,v-3),point(run,v-3),point(run,v+3),point(0,v+3)],'#29333b');
    ctx.save();
    ctx.shadowColor = '#ffb765'; ctx.shadowBlur = 4;
    for (let i=0; i<8; i++) {
      const u = i*run/8, end = u+run/11;
      panel(ctx,[point(u,v-1),point(end,v-1),point(end,v+1),point(u,v+1)],i%2 ? '#ffd688' : '#bb8353');
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawTunnel(ctx, road, west) {
  portalPlane(ctx, road, west);
  function arch(r, height, bevel, color) {
    panel(ctx,[[-r,0],[-r,bevel-height],[bevel-r,-height],[r-bevel,-height],[r,bevel-height],[r,0]],color);
  }
  // A ribbed pressure hood tapers to ground level behind the portal.
  const start = west ? -64 : 0;
  panel(ctx,[[start-46,start],[start+43,start],[start+117,start+69],[start+16,start+69]],'#21161166');
  const metal = ctx.createLinearGradient(-32,0,32,-25);
  metal.addColorStop(0,'#686d71'); metal.addColorStop(0.55,'#d2c7b5'); metal.addColorStop(1,'#99938b');
  let last;
  for (const u of [0, 3, 16, 19, 32, 35, 48, 51, 64]) {
    const d = start + u;
    const rib = u%16 === 3;
    const h = 66 - road.depth - 23*(d/64)**2 + (rib ? 1 : 0);
    const r = rib ? 44 : 42;
    const edge = [[d-r,d], [d-r,d-h+9], [d-r+12,d-h], [d+r-12,d-h], [d+r,d-h+9], [d+r,d]];
    if (last) {
      const colors = rib ? ['#be8050','#eeb276','#ffe0a0','#c48850'] : ['#404953','#787a75',metal,'#6c685e'];
      for (let i=0; i<4; i++) panel(ctx,[last[i],edge[i],edge[i+1],last[i+1]],colors[i]);
    }
    last = edge;
  }
  // Recessed louvers on the roof follow the slope of the cover.
  for (const u of [6,22,38,54]) {
    const d = start + u;
    const y = d - (66 - road.depth) + 23*(d/64)**2;
    for (let i=0; i<3; i++) {
      ctx.fillStyle = '#373d41';
      ctx.fillRect(d-15+i*2.5,y+i*2.5,30,1.3);
    }
  }
  if (west) {
    // Only the portion above the retaining wall is visible from this side.
    ctx.beginPath(); ctx.moveTo(-48,-80); ctx.lineTo(48,-80); ctx.lineTo(48,82); ctx.lineTo(-48,-14); ctx.clip();
    ctx.translate(0,road.depth);
    arch(42,66,10,'#222b33'); arch(40,64,10,'#dcc3a0');
    arch(38,62,10,'#82654c'); arch(36,60,10,'#29343f');
    ctx.shadowColor = '#53fcff'; ctx.shadowBlur = 5;
    arch(34,46,10,'#8be7e3');
    ctx.shadowBlur = 0;
    arch(33,44,10,'#0c141d');
    ctx.save();
    ctx.clip();
    for (const light of ['#5f96a0','#375867','#203542','#101f2b']) {
      ctx.translate(-6,-6);
      arch(32,44,9,light); arch(31,43,9,'#0a1018');
    }
    ctx.restore();
    ctx.translate(0,-53);
  } else {
    ctx.save(); ctx.translate(64,64); arch(42,11,9,'#25303b'); ctx.restore();
    // From the east end of the avenue we see across the hood.
    ctx.transform(1,1,0,1,-10,17);
  }
  ctx.fillStyle = '#111d25'; ctx.fillRect(-29,-5,58,10);
  ctx.fillStyle = '#ffda96'; ctx.font = 'bold 7px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('LUNAR DOMES',0,2.5,54);
  ctx.restore();
}
