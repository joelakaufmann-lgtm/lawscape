// World renderer: ground diamonds, back walls, then a single depth-sorted
// pass of props + actors (painter's algorithm). Also owns the camera.

import { TILE_W, TILE_H, gridToScreen, screenToGrid, diamondPath } from './iso.js';
import { PAL, shade, litGradient } from './palette.js';
import { atmosphere } from './weather.js';
import { figureShadow, plantShadow, sunlight } from './lighting.js';
import { dusk } from '../day.js';
import { landscapeFloor, BEACH_START } from '../world/landscape.js';
import { districtStandards } from '../world/court-flags.js';
import { prefs } from '../prefs.js';
import { conferenceLine } from '../data/legalquants.js';
import { growLights } from '../world/planting.js';
import { drawLQStairs, drawLQLanding } from '../world/lq-lobby.js';
import { wallAtlas } from '../world/regulatory-map.js';
import { roomWoofer } from '../audio/music.js';
import { PROPS, shadow } from '../world/props.js';
import { drawRamp, drawTunnel } from '../world/tunnels.js';
import { seatFacingAt } from '../world/zones.js';
import { STREET_ASPECT, marsDome, frameDome, drawMarsSurface, drawDomeBase, drawDomeGlass } from './mars-dome.js';
import { terrace, poolDepth } from '../world/luxury.js';
import { boardWake } from '../entities/regalia.js';
import { INTERIORS, paintInterior } from './interiors.js';
import { texture, landscape, elevation, flooring, frameInterior } from './habitat.js';

const DISTANT_PROPS=new Set(['basalt','gardenisland','perennials','cropbed','fir','palm','saguaro','tropical','succulent','tree','cactus','parasol']);
const TILE_COLORS = {
  '.': PAL.grass,
  ',': PAL.grassDark,
  '#': PAL.stone,
  'm': PAL.marble,
  'M': PAL.marbleDark,
  'w': PAL.wood,
  'r': PAL.burgundy,
  'g': '#5e7a68',
  'p': '#b3ada0',   // street pavement
  'a': '#3b4048',   // street asphalt
  'c': '#3b4048',   // crosswalk (painted in drawFloorDetail)
  'd': '#cdbd98',   // gravel park path
  'o': '#3f7f9c',   // pond
  'P': '#d9d3c4',   // plaza paving (the Supreme Court forecourt)
  'f': '#2e3440',   // raised data-center floor
  't': '#333b48',   // perforated cold-aisle grate
};

const WALL_COLORS = {
  wood: '#7a6248',
  marble: PAL.marbleDark,
  green: PAL.archiveGreen,
  burgundy: '#5d3540',
  navy: PAL.navy,
  steel: '#3b4452',
  graphite: '#23282f',
};

// Painter's depth for a figure. Someone seated on furniture (the couch, a desk
// chair) stands on a tile inside that prop's footprint; the prop's own depth is
// measured from its far corner, so it would otherwise draw over the figure.
// A figure seated on a north-facing seat (a gallery bench) shows its back.
function facesAway(zone, actor) {
  return ['sitting', 'watching', 'reviewing'].includes(actor.activity) && seatFacingAt(zone, actor.x, actor.y) === 'n';
}

// Standing attorneys often land on the same tile at a door. Fan out the
// artwork only. The player, paths, chairs and click targets never move.
export function arrivalOffsets(player, remotes) {
  const groups = new Map(), offsets = new Map();
  if (!remotes.length) return offsets;
  for (const { actor } of [{ actor: player }, ...remotes]) {
    if (actor.walking || actor.activity || actor.riding) continue;
    const key = actor.x + '/' + actor.y;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(actor);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const centered = group[0] === player;
    group.forEach((actor, i) => {
      const slot = centered ? Math.ceil(i/2) * (i%2 ? -1 : 1) : i - (group.length-1)/2;
      offsets.set(actor, slot * Math.min(38, 128 / group.length));
    });
  }
  return offsets;
}

export function actorDepth(zone, actor) {
  let depth = actor.x + actor.y;
  const tx = Math.round(actor.x), ty = Math.round(actor.y);
  for (const prop of zone.props) {
    if (prop.visible && !prop.visible()) continue;
    const def = PROPS[prop.type];
    if (!def || !def.solid) continue;
    const propDepth = (prop.x + def.w - 1) + (prop.y + def.h - 1) - 0.1;
    if (tx >= prop.x && tx < prop.x + def.w && ty >= prop.y && ty < prop.y + def.h) {
      // The occupant belongs behind the front grille, unlike a seated actor.
      if (prop.type !== 'cell') depth = Math.max(depth, propDepth + 0.05);
    } else if (def.w >= 3 && tx >= prop.x && tx < prop.x + def.w && ty >= prop.y + def.h && ty <= prop.y + def.h + 1) {
      // Wide furniture (the Justices' bench, the back bar) is sorted by its far
      // corner, which lies deeper than a figure standing right in front of its
      // near columns; that figure must still draw over it.
      depth = Math.max(depth, propDepth + 0.05);
    }
  }
  return depth;
}

export class WorldRenderer {
  constructor(canvas, presentation = null) {
    this.presentation = presentation;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cam = { x: 0, y: 0 };
    this.zoom = 1;
    this.streetZoom = 1;
    this.zoomMotion = null;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.viewScale = 1;
    this.aspect = 1;
    this.focus = null;      // smoothed world point the camera looks at
    this.focusZone = null;
    this.lastT = 0;
    this.resize();
    // A temporary presentation canvas sizes itself on render and can be
    // removed at the end of a hearing without leaving a window listener.
    if (!presentation) window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.dpr = dpr;
  }

  setZoom(value) {
    const target = Math.max(0.6, Math.min(2, Math.round(value * 100) / 100));
    if (target === this.zoom) return target;
    // Start from the visible frame even if a wheel or pinch is still moving.
    if (this.focusZone === 'street' && !this.directory && !this.reducedMotion?.matches) {
      this.zoomMotion = {
        from: this.streetZoom, start: performance.now()/1000,
        duration: .09 + Math.min(.25, Math.abs(this.streetZoom-target)*.62),
      };
    }
    this.zoom = target;
    return this.zoom;
  }

  // World space -> device pixels: screen = (world + cam) * zoom.
  applyWorldTransform(ctx = this.ctx) {
    const k = this.dpr * this.viewScale;
    ctx.setTransform(k*this.aspect, 0, 0, k, this.cam.x*k*this.aspect, this.cam.y*k);
  }

  // Mouse (CSS px) -> fractional grid coords, using the current camera.
  screenToWorld(mx, my) {
    return screenToGrid(mx / (this.viewScale*this.aspect) - this.cam.x, my / this.viewScale - this.cam.y);
  }

  // Grid coords -> CSS px on the canvas (for DOM overlays such as speech bubbles).
  worldToScreen(gx, gy) {
    const s = gridToScreen(gx, gy);
    return { x: (s.x + this.cam.x) * this.viewScale * this.aspect, y: (s.y + this.cam.y) * this.viewScale };
  }

  spritePoint(point) {
    const s=gridToScreen(point.x,point.y);
    s.x = s.x * this.aspect + (this.offsets?.get(point) || 0);
    return s;
  }

  surfaceTile(zone,x,y,t){
    const ch=zone.tile(x,y);
    if(ch==='x')return;
    const s=gridToScreen(x,y), ctx=this.ctx;
    const roadTile=zone.traffic && (ch==='a'||ch==='c');
    const c=TILE_COLORS[roadTile?'p':ch]||PAL.stone;
    diamondPath(ctx,s.x,s.y);
    ctx.fillStyle=shade(c,((x*31+y*17)%5)*.008-.016);
    ctx.fill();
    if(!roadTile)this.drawFloorDetail(zone,ch,x,y,s,c,t);
  }

  render(zone, player, npcs, hover, t, remotes = [], extras = []) {
    const { ctx } = this;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.canvas.width !== Math.round(w * (window.devicePixelRatio || 1)) || this.canvas.height !== Math.round(h*this.dpr)) this.resize();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // The camera eases toward the player and snaps on a zone change.
    const pp = gridToScreen(player.x, player.y);
    const dt = Math.min(0.1, Math.max(0, t - this.lastT));
    this.lastT = t;
    const showingArchive=zone.id==='lq_conference' && prefs.committee;
    if(!showingArchive)this.archiveStart=null;
    else this.archiveStart??=t;
    const archiveTime=showingArchive && !this.reducedMotion?.matches ? t-this.archiveStart : 0;
    if (!this.focus || this.focusZone !== zone.id || Math.hypot(pp.x - this.focus.x, pp.y - this.focus.y) > 420) {
      this.focus = { x: pp.x, y: pp.y };
      this.focusZone = zone.id;
    } else {
      const k = 1 - Math.exp(-dt * 9);
      this.focus.x += (pp.x - this.focus.x) * k;
      this.focus.y += (pp.y - this.focus.y) * k;
    }
    const dome = zone.traffic ? marsDome(zone) : null;
    if (!dome || this.directory || this.reducedMotion?.matches) this.zoomMotion = null;
    this.streetZoom = this.zoom;
    if (this.zoomMotion) {
      const {from,start,duration} = this.zoomMotion;
      const p = Math.max(0, (t-start)/duration);
      if (p >= 1) this.zoomMotion = null;
      else this.streetZoom = from + (this.zoom-from)*p*p*(3-2*p);
    }
    const street = dome && frameDome(dome.bounds,this.focus,this.streetZoom,w,h,this.directory);
    const sun = street && sunlight();
    this.offsets = remotes.length && !this.presentation ? arrivalOffsets(player, remotes) : null;
    this.aspect = street ? STREET_ASPECT : 1;
    this.viewScale = street ? street.scale : this.zoom;
    this.cam.x = street ? street.x : w/(2*this.zoom)-this.focus.x;
    this.cam.y = street ? street.y : h/(2*this.zoom)-this.focus.y+40;
    const interior = !zone.mansion && INTERIORS[zone.id];
    const backdrop = interior && texture(interior.file,this.presentation?.assets);
    if (zone.walls) frameInterior(this, zone, w, h, backdrop && interior);
    if (zone.id==='conference_room' && this.tablePanel) {
      const panel=this.tablePanel;
      const side=panel.left>2;
      const freeW=side?panel.left:w, freeH=side?h:panel.top;
      const scale=Math.max(.42,Math.min(1.28*this.zoom,freeW/370,(freeH-62)/252));
      const center=gridToScreen(4.8,4.5);
      this.viewScale=scale;
      this.cam.x=freeW/(2*scale)-center.x;
      this.cam.y=(freeH*.55+29)/scale-center.y+38;
    }
    if(this.trialFrame && interior){
      const {rect,anchor,focus}=this.trialFrame;
      const side=rect.left>w*.45, freeW=side?rect.left:w,freeH=side?h:rect.top;
      const {x,y,w:width,h:height}=interior.bounds;
      // Keep both doors, the witness box and the last row of the gallery
      // inside the unobscured viewport, including at high user zoom.
      const fit=Math.min(freeW/width,freeH/height);
      this.viewScale=focus?Math.min(1.7,fit*2.4):fit;
      this.cam.x=freeW/(2*this.viewScale)-(focus?anchor.x:x+width/2);
      this.cam.y=freeH/(2*this.viewScale)-(focus?anchor.y-52:y+height/2);
    }
    if (this.presentation) {
      const {x,y,width,height}=this.presentation;
      this.viewScale=Math.min(w/width,h/height);
      this.cam.x=w/(2*this.viewScale)-x;
      this.cam.y=h/(2*this.viewScale)-y;
    }
    // Keep the bubble and the speaker clear of the dialogue choices. On short
    // landscape screens the choices occupy the right half of the viewport.
    const speaker = this.bubbles?.find(b => b.speaker);
    if (speaker && zone.id === 'courtroom') {
      const at = this.worldToScreen(speaker.x, speaker.y);
      const tip = at.y - speaker.lift * this.viewScale;
      const side = h <= 550 && w >= 480;
      const x = side ? w * .26 : Math.max(105, Math.min(w - 105, at.x));
      const top = h <= 660 ? 102 : w <= 740 ? 298 : 224;
      const y = side ? Math.max(102, h * .41) : Math.max(top, Math.min(tip, h - 205 - 96 * this.viewScale));
      this.cam.x += (x - at.x) / this.viewScale;
      this.cam.y += (y - tip) / this.viewScale;
    }
    if(this.speakerFrame && !this.presentation){
      const {actor,height,panel}=this.speakerFrame;
      const side=panel&&panel.left>w*.47;
      const freeH=side?h:panel?.top??h,freeW=side?panel.left:w;
      const at=this.worldToScreen(actor.x,actor.y);
      const margin=Math.min(165,freeW/2);
      const center=Math.max(margin,Math.min(freeW-margin,at.x));
      const lift=this.viewScale*(actor.activity==='sitting'?80:103);
      const feet=Math.min(freeH-16,Math.max(height+lift+18,at.y));
      this.cam.x+=(center-at.x)/(this.viewScale*this.aspect);
      this.cam.y+=(feet-at.y)/this.viewScale;
    }
    if (street) {
      drawMarsSurface(ctx,street,w,h,texture('ground'),texture('port'),this.directory);
      // Prepaint the two granular garden details once on entry, in separate
      // idle slices. They otherwise first appear together on an overview pull.
      if(!this.shoreReady && !this.presentation){
        this.shoreReady=true;
        const warm=(left,right)=>{
          const sample=document.createElement('canvas');sample.width=240;sample.height=96;
          const brush=sample.getContext('2d');
          brush.scale(.15,.15);brush.translate(-left,left<0?-100:-1600);
          landscapeFloor(brush,left,right,0);
        };
        requestAnimationFrame(()=>{warm(-500,100);requestAnimationFrame(()=>warm(2800,4400));});
      }
    } else if (backdrop) {
      ctx.fillStyle='#030304';
      ctx.fillRect(0,0,w,h);
    } else this.drawBackdrop(zone,w,h);
    this.applyWorldTransform();
    if (street) {
      drawDomeBase(ctx,dome,street.pull);
      // The paved district starts at grid row five. Let its raised edge cast
      // a short shadow in the same direction as the pressure ring.
      ctx.save();
      ctx.transform(TILE_W/2,TILE_H/2,-TILE_W/2,TILE_H/2,0,0);
      for (const spread of [.62,.38,.16]) {
        ctx.fillStyle = '#210b072e';
        ctx.fillRect(.05-spread,4.7-spread,zone.w+2*spread,zone.h-5+2*spread);
      }
      ctx.restore();
    }

    const left = -this.cam.x, right = left + w/(this.viewScale*this.aspect);
    const top = -this.cam.y, bottom = top + h/this.viewScale;
    const wide=street && this.viewScale<.69 && texture('district-wide');
    let furnished = !!backdrop;
    if (backdrop) {
      paintInterior(ctx,backdrop,interior);
    } else {
      // Distant architecture and paving share one world-aligned raster. The
      // renderer still projects actors, cars, portal glows, weather and glass.
      if(wide)ctx.drawImage(wide,-840,-640,3580/(.55*STREET_ASPECT),1760/.55);
      // Skip tile detail outside the canvas at walking zoom.
      if(!wide)for (let y = 0; y < zone.h; y++) {
        // Intersect this isometric row with the viewport before asking for
        // terrain. Keep a half-tile margin for diamonds touching the edge.
        const start = Math.max(0, Math.ceil(left*2/TILE_W + y - 1), Math.ceil(top*2/TILE_H - y - 1));
        const end = Math.min(street ? BEACH_START-1 : zone.w-1,
          Math.floor(right*2/TILE_W + y + 1), Math.floor(bottom*2/TILE_H - y + 1));
        for (let x=start;x<=end;x++)this.surfaceTile(zone,x,y,t);
      }

      if (zone.traffic) {
        if(!wide)this.drawRoad(zone);
        landscapeFloor(ctx,left,right,this.reducedMotion?.matches?0:t);
        // The wide overview already contains its own baked shadows.
        ctx.save();
        if(!wide)for (const prop of zone.props) {
          if (!['tree','fir','palm','lamppost','tropical','saguaro','succulent'].includes(prop.type)) continue;
          const at = gridToScreen(prop.x,prop.y);
          if(at.x<left-180 || at.x>right+180 || at.y<top-80 || at.y>bottom+50)continue;
          plantShadow(ctx,at,prop,PROPS[prop.type].draw,sun,this.aspect);
        }
        ctx.restore();
      }
      if(!wide)this.drawFloorEdge(zone);
      if (zone.walls) flooring(ctx,zone);
      this.drawRoomLight(zone, t);
      if (zone.mansion) {
        terrace(ctx,this.reducedMotion?.matches ? 0 : t,zone.wallHeight,zone);
        furnished = true;
      } else furnished = zone.walls && elevation(ctx,zone);
    }

    if(zone.id==='registry')districtStandards(ctx,this.presentation?.assets);
    // ---- hover highlight (under the target) ----
    if (hover && hover.tiles) {
      ctx.strokeStyle = PAL.brassLight;
      ctx.lineWidth = 2.5;
      for (const tile of hover.tiles) {
        const s = gridToScreen(tile.x, tile.y);
        diamondPath(ctx, s.x, s.y);
        ctx.stroke();
      }
    }

    if (street) {
      ctx.save();ctx.scale(1/this.aspect,1);
      boardWake(ctx,player,t,this.aspect);
      for (const remote of remotes) boardWake(ctx,remote.actor,t,this.aspect);
      ctx.restore();
    }

    // ---- depth-sorted drawables ----
    const drawables = [];
    this.tagBoxes = [];

    if (zone.walls && !furnished) {
      const wallColor = WALL_COLORS[zone.walls] || PAL.stone;
      for (let x = 0; x < zone.w; x++) {
        drawables.push({ depth: x - 0.6, kind: 'wall', x, y: 0, color: wallColor });
      }
      for (let y = 1; y < zone.h; y++) {
        drawables.push({ depth: y - 0.6, kind: 'wall', x: 0, y, color: wallColor });
      }
    }

    // Portal glows sit above the backdrops (so a building's steps never hide
    // its own door) and below everything that stands on the floor.
    if(!this.presentation)drawables.push({ depth: -50, kind: 'portals' });

    for (const prop of zone.props) {
      if (prop.type==='committee' && !showingArchive) continue;
      if ((backdrop && interior.fixtures.has(prop.type)) || (furnished && prop.type === 'wallwindow')) continue;
      if (prop.visible && !prop.visible()) continue;
      const def = PROPS[prop.type];
      if (!def) continue;
      if(street){
        if(wide && (def.backdrop||prop.growth||DISTANT_PROPS.has(prop.type)))continue;
        const {x,y}=gridToScreen(prop.x,prop.y);
        // Rooflines can reach well above the camera. Cull buildings only
        // horizontally, leaving space for their wings and projecting signs.
        if(def.backdrop){
          if(x+def.w*TILE_W/2<left-180 || x>right+200)continue;
        }else if(x<left-180||x>right+180||y<top-90||y>bottom+260)continue;
      }
      drawables.push({
        // Buildings line the back row: always behind everything, left to right.
        depth: def.backdrop ? -100 + prop.x * 0.01 : (prop.x + def.w - 1) + (prop.y + def.h - 1) - 0.1,
        kind: 'prop', prop, def,
      });
      if(this.presentation && def.drawBack && prop.facing==='n') {
        drawables.push({depth:prop.x+def.w-1+prop.y+.12,kind:'backrest',prop,def});
      }
    }

    for (const npc of npcs) {
      if (npc.def.visible && !npc.def.visible()) continue;
      drawables.push({ depth: actorDepth(zone, npc.actor), kind: 'npc', npc });
    }
    for (const remote of remotes) {
      drawables.push({ depth: actorDepth(zone, remote.actor), kind: 'remote', remote });
    }
    drawables.push({ depth: actorDepth(zone, player), kind: 'player' });
    if (zone.traffic) {
      // We see into the west opening and over the roof of the east one.
      const { road } = zone.traffic;
      drawables.push({ depth: road.westGate + road.mid - 1.25, kind: 'tunnel', west: true },
        { depth: road.eastGate + road.mid + 2.5, kind: 'tunnel', west: false });
    }
    for (const extra of extras) drawables.push({ depth: extra.depth, kind: 'extra', extra });

    drawables.sort((a, b) => a.depth - b.depth);

    for (const d of drawables) {
      // Keep people and freestanding props upright and at their original
      // proportions. Only the footprint and architecture use the wider lens.
      const sprite = street && (d.kind==='player' || d.kind==='npc' || d.kind==='remote' || d.extra?.sprite ||
        (d.kind==='prop' && !d.def.backdrop));
      if (sprite) { ctx.save(); ctx.scale(1/this.aspect,1); }
      if (d.kind === 'wall') {
        this.drawWall(d, zone);
      } else if (d.kind === 'portals') {
        this.drawPortals(zone, t);
      } else if (d.kind === 'prop') {
        const s = gridToScreen(d.prop.x, d.prop.y);
        if (sprite) s.x *= this.aspect;
        if (!d.def.noShadow) {
          if (backdrop && d.def.solid) {
            ctx.save();
            ctx.globalAlpha=.54;
            shadow(ctx,s.x+6,s.y+5,d.def.w,d.def.h);
            ctx.restore();
          }
          shadow(ctx, s.x, s.y, d.def.w, d.def.h);
        }
        const shape=d.prop.growth;
        if(shape){
          const anchorX=s.x+16*(d.def.w-d.def.h),anchorY=s.y+8*(d.def.w+d.def.h-2);
          ctx.save();ctx.translate(anchorX,anchorY);
          ctx.transform(shape.width,0,shape.lean,shape.height,0,0);
          ctx.translate(-anchorX,-anchorY);
        }
        const plate = d.def.draw(ctx, s.x, s.y, d.prop, d.prop.type==='committee'?archiveTime:t,
          d.prop.type==='regulatory_wall' ? wallAtlas() : d.prop.type==='hifi_tower' ? roomWoofer() : undefined);
        if (d.prop.type === 'opendesk' && plate) {
          const k = this.viewScale;
          this.tagBoxes.push({ desk: d.prop, center: (plate.center + this.cam.x) * k, width: plate.width * k,
            top: (plate.top + this.cam.y) * k, base: (plate.base + this.cam.y) * k });
        }
        if (d.prop.type === 'opendesk' && d.prop.occupant) {
          const seated = a => a.x === d.prop.seat.x && a.y === d.prop.seat.y && ['sitting','reviewing'].includes(a.activity);
          const worker = seated(player) ? player : remotes.find(r => seated(r.actor))?.actor;
          if (worker) this.drawTyping(worker,t);
        }
        if(shape)ctx.restore();
        if(street)growLights(ctx,s.x,s.y,d.prop);
      } else if (d.kind === 'backrest') {
        const s=gridToScreen(d.prop.x,d.prop.y);
        d.def.drawBack(ctx,s.x,s.y);
      } else if (d.kind === 'npc') {
        const s = this.spritePoint(d.npc.actor);
        figureShadow(ctx,d.npc.actor,s,sun);
        d.npc.actor.backView = facesAway(zone, d.npc.actor);
        d.npc.actor.draw(ctx, s.x, s.y, t, false);
        if(!this.presentation)this.drawIndicator(d.npc.def, s, t);
      } else if (d.kind === 'tunnel') {
        drawTunnel(ctx, zone.traffic.road, d.west);
      } else if (d.kind === 'extra') {
        d.extra.draw(ctx, t, this.aspect);
      } else if (d.kind === 'remote') {
        const s = this.spritePoint(d.remote.actor);
        if (!poolDepth(zone,d.remote.actor)) figureShadow(ctx,d.remote.actor,s,sun);
        d.remote.actor.backView = facesAway(zone, d.remote.actor);
        this.drawAttorney(zone,d.remote.actor,s,t);
      } else {
        const s = this.spritePoint(player);
        player.backView = facesAway(zone, player);
        if (!poolDepth(zone,player)) figureShadow(ctx,player,s,sun);
        if ((backdrop || this.offsets?.has(player)) && player.activity!=='sitting') {
          ctx.save();
          ctx.shadowBlur=9; ctx.shadowColor='#65ffc8';
          ctx.strokeStyle='#9bffd9'; ctx.lineWidth=1.8;
          ctx.beginPath(); ctx.ellipse(s.x,s.y,21+Math.sin(t*3),10,0,0,Math.PI*2); ctx.stroke();
          ctx.restore();
        }
        this.drawAttorney(zone,player,s,t);
      }
      if (sprite) ctx.restore();
    }

    if (street) drawDomeGlass(ctx, dome, street.pull);
    if(street){
      ctx.save();ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      atmosphere(ctx,w,h,t,!!this.reducedMotion?.matches);ctx.restore();
    }
    if(street && dusk()){
      ctx.save();ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      const sky=ctx.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#192352');sky.addColorStop(.4,'#86483d');sky.addColorStop(1,'#101e4a');
      ctx.fillStyle=sky;ctx.globalAlpha=.41*dusk();ctx.fillRect(0,0,w,h);ctx.restore();
      for(const light of zone.props){
        if(!['lamppost','gardenlight'].includes(light.type))continue;
        const {x,y}=gridToScreen(light.x,light.y);
        const v=y-(light.type==='lamppost'?72:20);
        const glow=ctx.createRadialGradient(x,v,0,x,v,48);
        glow.addColorStop(0,'#ffda91b0');glow.addColorStop(1,'#ff9c2d00');
        ctx.save();ctx.globalAlpha=dusk();ctx.fillStyle=glow;ctx.fillRect(x-48,v-48,96,96);ctx.restore();
      }
    }
    ctx.scale(1/this.aspect,1);

    // Name tags last, so another attorney's name is never hidden behind furniture.
    // A visitor's nameplate would cover the witness and reporter during testimony.
    if (zone.id !== 'conference_room' || (!this.tablePanel && !npcs.length)) {
      // Reserve each desk plate before stacking other players’ names above it.
      this.tagBoxes.sort((a, b) => b.base - a.base);
      if(this.ownTag && (this.ownTag.flair?.length || this.offsets?.has(player))) {
        this.drawNameTag(this.ownTag,this.spritePoint(player),player,zone);
      }
      if(!this.presentation)for (const remote of remotes) this.drawNameTag(remote, this.spritePoint(remote.actor),remote.actor,zone);
    }
    if(showingArchive)this.drawBubble(conferenceLine(archiveTime),0);
    for (const bubble of this.bubbles || []) this.drawBubble(bubble, t);

    // Screen-space finish: a soft vignette pulls the eye to the room.
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.38, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(6,8,14,0)');
    vg.addColorStop(1, zone.outdoor ? 'rgba(6,8,14,0.42)' : 'rgba(6,8,14,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Portal glow tiles with a floating chevron.
  drawPortals(zone, t) {
    const { ctx } = this;
    for (const portal of zone.portals) {
      if (zone.id==='lq_lobby' && portal.to==='lq_hq') {drawLQStairs(ctx);continue;}
      const s = gridToScreen(portal.x, portal.y);
      if(portal.lift)drawLQLanding(ctx,s.x,s.y);
      if(zone.mansion){
        // Name both thresholds on the floor, even with the toolbar hidden.
        ctx.save();
        ctx.transform(1,.5,-1,.5,s.x,s.y);
        ctx.fillStyle=portal.villaRoom?'#075052':'#552b18';
        ctx.fillRect(-16,-16,32,32);
        ctx.strokeStyle='#eebb63';ctx.lineWidth=1.3;ctx.strokeRect(-15,-15,30,30);
        ctx.fillStyle='#ffecae';ctx.textAlign='center';ctx.font='bold 9px Georgia';
        ctx.fillText(portal.villaRoom?.toUpperCase()||'EXIT',0,4,26);
        ctx.restore();
        continue;
      }
      const pulse = 0.45 + Math.sin(t * 2.2) * 0.15;
      diamondPath(ctx, s.x, s.y);
      ctx.fillStyle = `rgba(217,182,86,${pulse})`;
      ctx.fill();
      ctx.strokeStyle = PAL.brass;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = PAL.brassLight;
      const cy = s.y - 16 - Math.sin(t * 2.2) * 3;
      ctx.beginPath();
      ctx.moveTo(s.x - 6, cy);
      ctx.lineTo(s.x + 6, cy);
      ctx.lineTo(s.x, cy + 7);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Hands and cuffs sit above the desktop. The seated body is behind it.
  drawTyping(actor,t) {
    const ctx=this.ctx, s=this.spritePoint(actor), look=actor.look;
    const suit=look.formal==='tuxedo'?'#141418':look.suit||PAL.navy;
    const stroke=(x,y,xx,yy,color,w)=>{
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
    };
    ctx.save();ctx.translate(s.x,s.y);ctx.lineCap='round';
    for(const side of [-1,1]){
      const tap=this.reducedMotion?.matches?0:Math.sin(t*10+side*1.7)*1.35;
      const x=side*6-2, y=-19+side*2.8+tap;
      stroke(side*10,-32,side*12,y-4,suit,5.7);
      stroke(side*12,y-4,x,y,look.shirt||'#fff3db',4.5);
      stroke(side*12,y-4,x+side*3,y-2,suit,5.5);
      stroke(x,y,x-1,y+1,PAL.skin[look.skin]||PAL.skin[0],4.4);
    }
    ctx.restore();
  }

  drawAttorney(zone, actor, s, t) {
    const deep=poolDepth(zone,actor), ctx=this.ctx;
    if(!deep) return actor.draw(ctx,s.x,s.y,t,true);
    ctx.save();
    ctx.beginPath();ctx.rect(s.x-46,s.y-108,92,110);ctx.clip();
    actor.draw(ctx,s.x,s.y+deep*(53+Math.sin(t*3)*1.7),t,true);
    ctx.restore();
    ctx.save();ctx.strokeStyle='#c4fffa';ctx.lineWidth=1.2;ctx.globalAlpha=deep*.8;
    ctx.beginPath();ctx.ellipse(s.x,s.y+1,16+Math.cos(t*4),3,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }

  // Fall back to the studio light while textures load.
  drawBackdrop(zone, w, h) {
    const { ctx } = this;
    if (landscape(ctx,w,h)) return;
    const g = ctx.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h * 0.45, Math.max(w, h) * 0.75);
    g.addColorStop(0, zone.light?.backdrop?.[0] ?? '#2a2533');
    g.addColorStop(1, zone.light?.backdrop?.[1] ?? '#0f0d14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // The floor is a slab with thickness: its two camera-facing edges get a lit
  // side, which makes each room read as a built set instead of a flat decal.
  drawFloorEdge(zone) {
    const { ctx } = this;
    const depth = zone.outdoor ? 10 : 19;
    const filled = (x, y) => x >= 0 && y >= 0 && x < zone.w && y < zone.h && zone.tile(x, y) !== 'x';
    for (let y = 0; y < zone.h; y++) {
      for (let x = 0; x < zone.w; x++) {
        if (!filled(x, y)) continue;
        const s = gridToScreen(x, y);
        const S = { x: s.x, y: s.y + TILE_H / 2 }, E = { x: s.x + TILE_W / 2, y: s.y }, W = { x: s.x - TILE_W / 2, y: s.y };
        const base = zone.outdoor ? '#875337' : '#8d6241';
        if (!filled(x, y + 1)) {
          ctx.fillStyle = litGradient(ctx, 0, W.y, 0, S.y + depth, base, -0.2, -0.42);
          ctx.beginPath(); ctx.moveTo(W.x, W.y); ctx.lineTo(S.x, S.y); ctx.lineTo(S.x, S.y + depth); ctx.lineTo(W.x, W.y + depth); ctx.closePath(); ctx.fill();
        }
        if (!filled(x + 1, y)) {
          ctx.fillStyle = litGradient(ctx, 0, E.y, 0, S.y + depth, base, -0.3, -0.5);
          ctx.beginPath(); ctx.moveTo(S.x, S.y); ctx.lineTo(E.x, E.y); ctx.lineTo(E.x, E.y + depth); ctx.lineTo(S.x, S.y + depth); ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  // Indoor light: darkness gathered where floor meets wall, a warm pool
  // from the ceiling in the middle, and daylight spilling in below each window.
  // `zone.light` overrides the defaults: `dark` (wall shadow alpha), `pool`
  // ('r,g,b') and `poolAlpha` for the centre pool.
  drawRoomLight(zone, t) {
    if (zone.outdoor || !zone.walls) return;
    const { ctx } = this;
    const L = zone.light || {}, dark = L.dark ?? 0.42, pool = L.pool ?? '255,226,170', poolAlpha = L.poolAlpha ?? 0.16;
    const N = gridToScreen(0.5, 0.5), E = gridToScreen(zone.w - 0.5, 0.5);
    const S = gridToScreen(zone.w - 0.5, zone.h - 0.5), W = gridToScreen(0.5, zone.h - 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(N.x, N.y - TILE_H / 2); ctx.lineTo(E.x + TILE_W / 2, E.y); ctx.lineTo(S.x, S.y + TILE_H / 2); ctx.lineTo(W.x - TILE_W / 2, W.y);
    ctx.closePath(); ctx.clip();
    // Tile space covering the whole room: 32 units per tile, origin at the back corner.
    const o = gridToScreen(0.5, 0.5);
    ctx.transform(1, 0.5, -1, 0.5, o.x, o.y - TILE_H / 2);
    const fw = (zone.w - 1) * 32, fh = (zone.h - 1) * 32;
    let g = ctx.createLinearGradient(0, 0, 0, 58);
    g.addColorStop(0, `rgba(8,6,14,${dark})`); g.addColorStop(1, 'rgba(8,6,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, fw, 58);
    g = ctx.createLinearGradient(0, 0, 58, 0);
    g.addColorStop(0, `rgba(8,6,14,${dark})`); g.addColorStop(1, 'rgba(8,6,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 58, fh);
    const cx = fw / 2, cy = fh / 2, r = Math.max(fw, fh) * 0.62;
    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${pool},${poolAlpha})`); g.addColorStop(1, `rgba(${pool},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, fw, fh);
    for (const prop of zone.props) {
      if (prop.visible && !prop.visible()) continue;
      if (prop.type === 'serverrack') {
        // Rack LEDs throw a little blue onto the floor in front of them.
        const rx = (prop.x - 0.5) * 32 + 16, ry = (prop.y - 0.5) * 32 + 40;
        g = ctx.createRadialGradient(rx, ry, 0, rx, ry, 40);
        g.addColorStop(0, 'rgba(90,160,255,0.07)'); g.addColorStop(1, 'rgba(90,160,255,0)');
        ctx.fillStyle = g; ctx.fillRect(rx - 40, ry - 40, 80, 80);
        continue;
      }
      if (prop.type !== 'wallwindow') continue;
      // Windows sit on the back wall (y = 0); light falls forward and slightly east.
      const x0 = (prop.x - 0.5) * 32 + 4;
      g = ctx.createLinearGradient(0, 0, 0, 150);
      g.addColorStop(0, 'rgba(255,238,200,'+(.3*(1-dusk()))+')'); g.addColorStop(1, 'rgba(255,238,200,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 26, 0); ctx.lineTo(x0 + 66, 150); ctx.lineTo(x0 + 22, 150); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Speech bubbles stay at reading size regardless of the room zoom.
  drawBubble(bubble, t) {
    const { ctx } = this;
    const at = this.spritePoint(bubble.anchor || bubble), k = 1 / this.viewScale;
    const words = String(bubble.text).split(' '), rows = [];
    ctx.save();
    const font = bubble.speaker ? '12px Verdana, sans-serif' : '11px Verdana, sans-serif';
    ctx.font = font;
    const limit = bubble.speaker || bubble.seated ? 4 : 3;
    let row = '';
    for (const word of words) {
      const next = row ? `${row} ${word}` : word;
      if (ctx.measureText(next).width > 170 && row) { rows.push(row); row = word; } else row = next;
      if (rows.length === limit) break;
    }
    if (row && rows.length < limit) rows.push(row);
    else if (rows.length === limit) rows[limit-1] = `${rows.at(-1).slice(0, 26)}…`;
    const textWidth = Math.max(...rows.map((text) => ctx.measureText(text).width));
    const labelHeight = bubble.speaker ? 17 : 0;
    if (bubble.speaker) ctx.font = 'bold 12px Verdana, sans-serif';
    const width = Math.max(textWidth, bubble.speaker ? ctx.measureText(bubble.speaker).width : 0) + 16;
    const height = rows.length * 14 + 10 + labelHeight;
    const sway = bubble.speaker ? 0 : Math.sin(t * 2) * 1.2;
    ctx.translate(at.x, at.y - (bubble.lift || 96) + sway);
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(255,253,246,0.96)'; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 1.2;
    const tail = bubble.speaker ? 12 : 8;
    ctx.beginPath(); ctx.roundRect(-width / 2, -height - tail, width, height, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -tail-.6); ctx.lineTo(0, 0); ctx.lineTo(6, -tail-.6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,253,246,0.96)'; ctx.fillRect(-5.6, -tail-2.4, 12.4, 2.6);
    ctx.translate(0, 8 - tail);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (bubble.speaker) {
      ctx.fillStyle = PAL.burgundy;
      ctx.fillText(bubble.speaker, 0, -height + 8);
    }
    ctx.font = font;
    ctx.fillStyle = PAL.ink;
    rows.forEach((text, i) => ctx.fillText(text, 0, -height + 8 + labelHeight + i * 14));
    ctx.restore();
  }

  // Parchment tag above another player's head: display name plus status line.
  drawNameTag(remote, at, actor, zone) {
    const { ctx } = this;
    // Tags keep one size on screen at every zoom level.
    const k = 1 / this.viewScale;
    const screenX = (at.x + this.cam.x * this.aspect) * this.viewScale;
    if (screenX < 0 || screenX > this.canvas.clientWidth) return;
    // A seated associate's username already appears on the desk. Keep their
    // status and flair just above their head without repeating the name.
    const atDesk = zone?.id === 'associates' && this.tagBoxes.some(({desk}) =>
      desk?.occupant && desk.occupant === remote.name && desk.seat.x === actor.x && desk.seat.y === actor.y);
    const status = this.offsets?.has(actor) ? '' : String(remote.label || '');
    const flair=remote.record?.flair||remote.flair||[];
    if (atDesk && (!status || status === 'At my desk') && !flair.length) return;
    ctx.save();
    const lift = atDesk ? 66 : Math.max(actor?.riding ? 103 : 92, (actor?.height || 0) + 4);
    const top = at.y - lift + (zone?.mansion ? poolDepth(zone,actor)*49 : 0);
    ctx.translate(at.x, top);
    ctx.scale(k, k);
    const s = { x: 0, y: 92 };
    const name = atDesk ? status || 'At my desk' : String(remote.name || 'Attorney');
    const label = atDesk ? '' : status;
    ctx.font = 'bold 11px Verdana, sans-serif';
    const nameWidth = ctx.measureText(name).width;
    ctx.font = '10px Verdana, sans-serif';
    const labelWidth = label ? ctx.measureText(label).width : 0;
    const rows=[];
    for(const text of flair){
      const size=ctx.measureText(text).width+10;
      if(!rows.length||rows.at(-1).size+size>172)rows.push({size:0,tags:[]});
      const row=rows.at(-1);row.size+=size;row.tags.push({text,size});
    }
    const width=Math.max(nameWidth,labelWidth,...rows.map(r=>r.size))+12;
    const height=(label?30:18)+rows.length*15;
    const shift = Math.max(width/2 + 3 - screenX, Math.min(0, this.canvas.clientWidth - width/2 - 3 - screenX));
    // Long names at a shared doorway can still overlap after the people
    // spread out. Stack only the plates that would cover one another.
    const center = screenX + shift, bottom = (top + this.cam.y) * this.viewScale;
    let base = bottom;
    for (const box of this.tagBoxes) {
      if (Math.abs(center - box.center) < (width + box.width) / 2 + 3 &&
          base > box.top - 3 && base - height < box.base + 3) base = box.top - 3;
    }
    this.tagBoxes.push({ center, width, base, top: base - height });
    this.tagBoxes.sort((a, b) => b.base - a.base);
    ctx.translate(shift, base - bottom);
    const x = s.x - width / 2, y = s.y - 92 - height;
    ctx.fillStyle = remote === this.ownTag ? '#b6f4dc' : 'rgba(243,233,210,0.92)';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x, y, width, height, 3); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText(name, s.x, y + 13);
    ctx.font='10px Verdana, sans-serif';
    for(const [i,row] of rows.entries()){
      let left=-row.size/2;
      for(const {text,size} of row.tags){
        ctx.fillStyle='#244642';ctx.fillRect(left+1,y+16+i*15,size-2,13);
        ctx.fillStyle='#c4ffec';ctx.fillText(text,left+size/2,y+26+i*15);left+=size;
      }
    }
    if (label) {
      ctx.fillStyle = '#52635a';
      ctx.font = '10px Verdana, sans-serif';
      ctx.fillText(label, s.x, y + 25 + rows.length*15);
    }
    ctx.textAlign = 'start';
    ctx.restore();
  }

  drawRoad(zone) {
    const { ctx } = this, { road } = zone.traffic;
    const start = road.westGate + road.ramp, end = road.eastGate - road.ramp;
    ctx.save();
    ctx.transform(32,16,-32,16,0,0);
    for (const [width, color] of [[2.48,'#aabecc'], [2.32,'#43505b'], [2.13,'#3a424a']]) {
      ctx.fillStyle = color;
      ctx.fillRect(start, road.mid-width/2, end-start, width);
    }
    ctx.fillStyle = '#c8b780';
    for (let x=start+0.5; x<end-0.5; x+=2) ctx.fillRect(x,road.mid-0.03,0.70,0.065);
    ctx.fillStyle = '#e3e1d4';
    for (const {x0,x1,y0,y1} of zone.crossings) {
      for (let x=x0-0.4; x<x1+0.4; x+=0.3) ctx.fillRect(x,y0-0.5,0.14,y1-y0+1);
    }
    ctx.restore();
    drawRamp(ctx, road, true);
    drawRamp(ctx, road, false);
  }

  // Surface detail in tile space: x runs along +u, y along +v, 32 units per tile.
  drawFloorDetail(zone, ch, x, y, s, base, t = 0) {
    const { ctx } = this;
    ctx.save();
    ctx.transform(1, 0.5, -1, 0.5, s.x, s.y - TILE_H / 2);
    if (zone.outdoor) {
      const garden = texture('garden');
      const patch = ch==='.'||ch===',' ? 0 : ch==='p'||ch==='P' ? 1 : ch==='o'?2:ch==='d'?3:null;
      if (garden && patch!==null) {
        const w=garden.width/2,h=garden.height/2,n=patch===2?5:8;
        ctx.globalAlpha=[.69,.51,.85,.68][patch];
        ctx.drawImage(garden,(patch%2)*w+5+(x%n)*(w-10)/n,Math.floor(patch/2)*h+5+(y%n)*(h-10)/n,
          (w-10)/n,(h-10)/n,0,0,32.4,32.4);
        ctx.globalAlpha=1;
      }
    }
    if (ch === 'p') {
      // Paving slabs with seams, and a kerb edge where the pavement meets the road.
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 15.5, 32, 0.8); ctx.fillRect(15.5, 0, 0.8, 32);
      if (y + 1 < zone.h && ['a', 'c'].includes(zone.tile(x, y + 1))) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, 28, 32, 4); }
      if (y > 0 && ['a', 'c'].includes(zone.tile(x, y - 1))) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, 0, 32, 4); }
    } else if (ch === 'a' || ch === 'c') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 3; i++) ctx.fillRect((x * 13 + y * 7 + i * 11) % 30, (x * 5 + i * 9) % 30, 1.5, 1.5);
      // Wet-look sheen: the road picks up a little of the dusk sky.
      ctx.fillStyle = 'rgba(190,150,170,0.05)'; ctx.fillRect(0, 8, 32, 10);
      const roadAbove = y > 0 && ['a', 'c'].includes(zone.tile(x, y - 1)), roadBelow = y + 1 < zone.h && ['a', 'c'].includes(zone.tile(x, y + 1));
      if (ch === 'c') { ctx.fillStyle = 'rgba(240,236,220,0.85)'; for (let i = 3; i < 32; i += 10) ctx.fillRect(i, 0, 5.5, 32); }
      else {
        if (roadAbove && !roadBelow) { /* far lane edge */ }
        if (roadBelow && !roadAbove && x % 2 === 0) { ctx.fillStyle = '#d9c98a'; ctx.fillRect(4, 30.4, 18, 1.6); }
        // Glowing guide strips for the driverless cars.
        if (!roadAbove) { ctx.fillStyle = 'rgba(120,230,255,0.35)'; ctx.fillRect(0, 2.5, 32, 0.9); }
        if (!roadBelow) { ctx.fillStyle = 'rgba(120,230,255,0.35)'; ctx.fillRect(0, 28.6, 32, 0.9); }
      }
    } else if (ch === '.' || ch === ',') {
      for (let i = 0; i < 7; i++) {
        const gx = (x * 17 + y * 29 + i * 13) % 30, gy = (x * 23 + y * 11 + i * 7) % 30;
        ctx.fillStyle = i % 2 ? 'rgba(170,210,130,0.28)' : 'rgba(30,70,40,0.25)';
        ctx.fillRect(gx, gy, 1, 2.6);
      }
    } else if (ch === 'd') {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.3)' : 'rgba(110,90,60,0.3)';
        ctx.fillRect((x * 19 + y * 7 + i * 11) % 30, (x * 5 + y * 13 + i * 17) % 30, 1.6, 1.6);
      }
    } else if (ch === 'o') {
      const shimmer = ctx.createLinearGradient(0, 0, 32, 32);
      shimmer.addColorStop(0, 'rgba(180,225,240,0.28)'); shimmer.addColorStop(1, 'rgba(20,50,80,0.25)');
      ctx.fillStyle = shimmer; ctx.fillRect(0, 0, 32, 32);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.7;
      const k = (t * 0.6 + ((x * 3 + y * 5) % 7) / 7) % 1;
      ctx.beginPath(); ctx.moveTo(4 + k * 10, 10 + ((x + y) % 3) * 6); ctx.lineTo(16 + k * 10, 10 + ((x + y) % 3) * 6); ctx.stroke();
      if ((x * 5 + y * 3) % 6 === 0) { ctx.fillStyle = '#5b9560'; ctx.beginPath(); ctx.arc(20, 22, 4, 0.4, Math.PI * 2); ctx.lineTo(20, 22); ctx.fill(); }
    } else if (ch === 'P') {
      // Plaza paving: staggered marble slabs with a faint seam.
      ctx.fillStyle = 'rgba(60,50,40,0.14)';
      ctx.fillRect(0, 15.5, 32, 0.8);
      const off = (y % 2) * 8;
      ctx.fillRect(7.5 + off, 0, 0.8, 16); ctx.fillRect(23.5 + off - (off ? 16 : 0), 16, 0.8, 16);
      if ((x * 5 + y * 3) % 7 === 0) { ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(0, 0, 32, 16); }
    } else if (ch === 'f') {
      // Raised floor tiles: a seam cross, four corner screws and a cool sheen.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, 15.5, 32, 0.8); ctx.fillRect(15.5, 0, 0.8, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (const [sx, sy] of [[2, 2], [13, 2], [2, 13], [13, 13], [18, 18], [29, 18], [18, 29], [29, 29]]) ctx.fillRect(sx, sy, 1.2, 1.2);
      ctx.fillStyle = 'rgba(90,150,255,0.04)'; ctx.fillRect(0, 0, 32, 16);
    } else if (ch === 't') {
      // Perforated grate in the cold aisle: chilled air rises through the dots.
      ctx.fillStyle = 'rgba(90,150,255,0.08)'; ctx.fillRect(0, 0, 32, 32);
      ctx.fillStyle = 'rgba(140,190,255,0.35)';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) ctx.fillRect(3 + i * 5, 3 + j * 5, 1.6, 1.6);
      // Hazard tape where the aisle meets the plain floor.
      const plain = (tx, ty) => ty >= 0 && ty < zone.h && zone.tile(tx, ty) === 'f';
      for (const [edge, top] of [[plain(x, y - 1), true], [plain(x, y + 1), false]]) {
        if (!edge) continue;
        for (let i = 0; i < 32; i += 4) { ctx.fillStyle = (i / 4) % 2 ? '#1a1a1a' : '#e0c43a'; ctx.fillRect(i, top ? 0 : 30, 4, 2); }
      }
    } else if (ch === 'w') {
      // Four boards per tile, each with its own tone, seams and staggered end joints.
      for (let row = 0; row < 4; row++) {
        const n = (x * 7 + y * 13 + row * 5) % 7;
        ctx.fillStyle = shade(base, (n - 3) * 0.012);
        ctx.fillRect(0, row * 8, 32, 8);
        ctx.fillStyle = 'rgba(255,230,190,0.05)';
        ctx.fillRect(0, row * 8 + 2 + (n % 3), 32, 0.6);
        ctx.fillStyle = 'rgba(30,16,8,0.32)';
        ctx.fillRect(0, row * 8 + 7.4, 32, 0.6);
        const joint = ((x * 11 + y * 5 + row * 19) % 4) * 8 + 4;
        ctx.fillRect(joint, row * 8, 0.6, 8);
      }
    } else if (ch === 'r') {
      // Rug: pile texture, a border wherever the rug meets bare floor, and a medallion motif.
      const rug = (tx, ty) => tx >= 0 && ty >= 0 && tx < zone.w && ty < zone.h && zone.tile(tx, ty) === 'r';
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 32; i += 3) ctx.fillRect(0, i, 32, 0.5);
      const edges = { top: !rug(x, y - 1), bottom: !rug(x, y + 1), left: !rug(x - 1, y), right: !rug(x + 1, y) };
      const band = (bx, by, bw, bh, color) => { ctx.fillStyle = color; ctx.fillRect(bx, by, bw, bh); };
      const dark = shade(base, -0.16), gold = 'rgba(217,182,86,0.75)';
      if (edges.left) { band(0, 0, 5, 32, dark); band(5.5, 0, 1, 32, gold); }
      if (edges.right) { band(27, 0, 5, 32, dark); band(26, 0, 1, 32, gold); }
      if (edges.top) { band(0, 0, 32, 5, dark); band(edges.left ? 5.5 : 0, 5.5, 32 - (edges.left ? 5.5 : 0) - (edges.right ? 5.5 : 0), 1, gold); }
      if (edges.bottom) { band(0, 27, 32, 5, dark); band(edges.left ? 5.5 : 0, 25.5, 32 - (edges.left ? 5.5 : 0) - (edges.right ? 5.5 : 0), 1, gold); }
      ctx.fillStyle = shade(base, 0.07);
      ctx.beginPath(); ctx.moveTo(16, 10); ctx.lineTo(22, 16); ctx.lineTo(16, 22); ctx.lineTo(10, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(217,182,86,0.35)';
      ctx.fillRect(15.3, 15.3, 1.4, 1.4);
    } else if (ch === 'm' || ch === 'M') {
      ctx.strokeStyle = 'rgba(120,110,95,0.18)';
      ctx.lineWidth = 0.5;
      if ((x * 3 + y * 7) % 4 === 0) {
        ctx.beginPath(); ctx.moveTo(2, 6 + (x % 3) * 6); ctx.bezierCurveTo(10, 2, 18, 22, 30, 14 + (y % 3) * 4); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(0.5, 31.5); ctx.lineTo(0.5, 0.5); ctx.lineTo(31.5, 0.5); ctx.stroke();
    }
    ctx.restore();
    if (!['w','r','o','.',',','d'].includes(ch)) {
      diamondPath(ctx, s.x, s.y);
      ctx.strokeStyle = 'rgba(20,20,30,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  drawWall(d, zone) {
    const { ctx } = this;
    const s = gridToScreen(d.x, d.y);
    const zc = 78;
    const half = TILE_W / 2, hh = TILE_H / 2;
    const N = { x: s.x, y: s.y - hh }, E = { x: s.x + half, y: s.y },
          S = { x: s.x, y: s.y + hh }, W = { x: s.x - half, y: s.y };
    const quad = (a, b, z0, z1, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - z1); ctx.lineTo(b.x, b.y - z1);
      ctx.lineTo(b.x, b.y - z0); ctx.lineTo(a.x, a.y - z0);
      ctx.closePath(); ctx.fill();
    };
    const left = litGradient(ctx, 0, S.y - zc, 0, S.y, d.color, -0.02, -0.14);
    const right = litGradient(ctx, 0, S.y - zc, 0, S.y, d.color, -0.14, -0.27);
    quad(W, S, 0, zc, left);
    quad(S, E, 0, zc, right);
    ctx.fillStyle = shade(d.color, 0.05);
    ctx.beginPath();
    ctx.moveTo(N.x, N.y - zc); ctx.lineTo(E.x, E.y - zc);
    ctx.lineTo(S.x, S.y - zc); ctx.lineTo(W.x, W.y - zc);
    ctx.closePath(); ctx.fill();

    // Millwork on the face that looks into the room: baseboard, wainscot
    // panels, chair rail and crown molding.
    const faces = [];
    if (d.y === 0) faces.push([W, S, d.color, -0.08]);
    if (d.x === 0 && d.y > 0) faces.push([S, E, d.color, -0.2]);
    if (d.x === 0 && d.y === zone.h - 1) faces.push([W, S, d.color, -0.08]);
    for (const [a, b, color, tone] of faces) {
      const t = (amt) => shade(color, tone + amt);
      const lerp = (k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      quad(a, b, 0, 7, t(-0.24));
      quad(a, b, 7, 8, t(0.06));
      quad(a, b, 8, 30, t(-0.06));
      const p0 = lerp(0.12), p1 = lerp(0.88);
      quad(p0, p1, 12, 26, t(-0.1));
      quad(p0, p1, 25, 26, t(0.04));
      quad(p0, p1, 12, 13, t(-0.16));
      quad(a, b, 30, 33, t(0.08));
      quad(a, b, 29, 30, t(-0.22));
      quad(a, b, 70, 71, t(-0.18));
      quad(a, b, 71, 78, t(0.07));
      quad(a, b, 77, 78, t(0.14));
    }
  }

  // Overhead icon: gold § = task giver, parchment dot = dialogue.
  drawIndicator(def, s, t) {
    const { ctx } = this;
    if (!def.icon) return;
    const y = s.y - 91 - Math.sin(t * 2.5) * 3;
    if (def.icon === 'task') {
      ctx.fillStyle = PAL.brass;
      ctx.beginPath(); ctx.arc(s.x, y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.parchment;
      ctx.font = 'bold 13px Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('§', s.x, y + 1);
    } else {
      ctx.fillStyle = PAL.parchment;
      ctx.beginPath(); ctx.arc(s.x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.textBaseline = 'alphabetic';
  }
}
