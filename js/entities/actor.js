// Actors: the player and NPCs. Position is fractional grid coords; movement
// follows an A* path of tile steps. Drawing is a layered paper-doll figure.

import { silk, cowboyHat, wizardHat, flyingBroom, stardust, vegasShades, boot, bolo, luxuryCase, sunsetDeck } from './regalia.js';
import { PAL, shade } from '../engine/palette.js';
import { drawRobotJustice } from './justices.js';
import { drawCounselHead } from './advocates.js';
import { drawCrew } from './crew.js';
import { drawLawClerk, drawProfessor, drawLithium, drawCopperfield, drawRobotButler, drawRobotTech, drawRobotReporter, drawRobotBarber, drawPet } from './robots.js';

// Counsel faces the bench while standing. Seated figures turn only when
// their furniture faces into the scene. Robots and pets ignore this.
export function facesAway(activity, backView) {
  return activity === 'arguing' || (!!backView && ['reviewing','watching','sitting'].includes(activity));
}

export class Actor {
  constructor(x, y, look = {}, opts = {}) {
    this.x = x;
    this.y = y;
    this.look = look;             // { suit, skin (index), hair (index) }
    this.npc = opts.npc || null;  // zone npc def, if any
    this.speed = opts.speed || 3; // tiles per second
    this.path = [];
    this.facing = 1;              // -1 left, 1 right (screen-space flip)
    this.onArrive = null;         // callback when path completes
    this.activity = null;
    this.rise = 1;                // 0 to 1 as a passenger stands up behind the cab
    this.backView = false;        // renderer sets it; seated figures then face away from the camera
  }

  get walking() { return this.path.length > 0; }
  get tileX() { return Math.round(this.x); }
  get tileY() { return Math.round(this.y); }
  get flying() { return !!(this.riding && this.look.broom); }

  // Extra space above the head in mirrors and multiplayer name tags.
  get height() {
    const head = this.look.hat === 'wizard' ? 105 : this.look.hat === 'cowboy' ? 90 : 85;
    return head + (this.flying ? 14 : this.riding ? 9 : 0);
  }

  setPath(path, onArrive = null) {
    this.path = path || [];
    this.onArrive = onArrive;
  }

  stop() {
    this.path = [];
    this.onArrive = null;
  }

  update(dt) {
    if (!this.path.length) return;
    const target = this.path[0];
    const dx = target.x - this.x, dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dt;
    // screen-space horizontal direction decides the sprite flip
    const sdx = (dx - dy);
    if (Math.abs(sdx) > 0.01) this.facing = sdx > 0 ? 1 : -1;
    if (dist <= step) {
      this.x = target.x;
      this.y = target.y;
      this.path.shift();
      if (!this.path.length && this.onArrive) {
        const cb = this.onArrive;
        this.onArrive = null;
        cb();
      }
    } else {
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
    }
  }

  // Original articulated figure shared by portraits, the creator and the world.
  // Adult proportions: a small head, visible neck, tapered torso and long legs.
  draw(ctx, sx, sy, t, isPlayer = false) {
    if (this.activity === 'riding') return;
    if (this.sparkleAt != null) {
      const age = (t - this.sparkleAt) / .85;
      if (age >= 1) this.sparkleAt = null;
      else if (age >= 0) stardust(ctx,sx,sy,age);
    }
    const flying = this.flying;
    if(this.riding && !flying){
      ctx.save();ctx.translate(sx,sy-3);ctx.rotate(.22*this.facing);
      ctx.fillStyle='#0a223779';ctx.beginPath();ctx.ellipse(0,5,29,6,0,0,Math.PI*2);ctx.fill();
      if (this.look.sunsetBoard) sunsetDeck(ctx, this.facing || 1);
      else {
        ctx.shadowColor='#41faff';ctx.shadowBlur=10;
        for(const [h,color] of [[0,'#76ffff'],[-3,'#1e3450'],[-6,'#d8ad60']]){
          ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(0,h,29,6,0,0,Math.PI*2);ctx.fill();
        }
        ctx.fillStyle='#28455f';ctx.fillRect(-17,-10,34,7);
      }
      ctx.restore();sy-=9;
    }
    const look = this.look;
    // The two office portraits use a fixed pose in the same style as the avatar creator.
    const automaton=look.portrait==='adams';
    if (look.professor) { drawProfessor(ctx,sx,sy); return; }
    if (look.media){
      drawRobotTech(ctx,sx,sy,t);
      ctx.save();ctx.translate(sx,sy);ctx.lineWidth=2;
      ctx.strokeStyle='#dbad64';ctx.beginPath();ctx.moveTo(10,-43);ctx.lineTo(18,-65);ctx.stroke();
      ctx.fillStyle='#98dffd';ctx.fillRect(-8,-74,17,5);
      ctx.fillStyle='#c45137';ctx.fillRect(11,-61,16,10);ctx.fillStyle='white';ctx.font='bold 7px Verdana';ctx.fillText('TV',13,-53);
      ctx.fillStyle='#213448';ctx.beginPath();ctx.arc(17,-65,6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#a8eff7';ctx.fillRect(15,-68,3,3);
      ctx.restore();return;
    }
    if (look.counselBot && this.recordingTime!=null) t=this.recordingTime;
    if (look.robotJustice) {
      const seated = this.activity === 'sitting';
      drawRobotJustice(ctx, sx, sy, look.robotJustice, {
        seated, facing: this.facing,
        stride: !seated && this.walking && !this.waiting ? Math.sin(t * 9) : 0,
        voice: this.speechLeft > 0 ? .55 + .45 * Math.sin(t * 19) : 0,
      });
      return;
    }
    if (look.robotTailor) { drawRobotButler(ctx,sx,sy,t,'tailor'); return; }
    if (look.robotButler) { drawRobotButler(ctx,sx,sy,t,look.coffee?'coffee':'drink'); return; }
    if (look.robotWaiter) { drawRobotButler(ctx,sx,sy,t,look.carryingMeal ? 'dinner' : 'menu'); return; }
    if(look.officer){
      drawRobotTech(ctx,sx,sy,t);
      ctx.save();ctx.translate(sx,sy);ctx.fillStyle='#172942';
      ctx.fillRect(-15,-75,30,9);ctx.fillRect(-18,-67,36,3);ctx.fillRect(-13,-46,26,19);
      ctx.fillStyle='#ffda77';ctx.font='bold 11px Georgia';ctx.fillText('★',-5,-66);ctx.fillText('★',2,-34);ctx.restore();return;
    }
    if (look.robotLawClerk) { drawLawClerk(ctx,sx,sy,t,look.robotLawClerk,this.facing,this.walking); return; }
    if (look.robotTech) { drawRobotTech(ctx,sx,sy,t); return; }
    if (look.lithium) { drawLithium(ctx,sx,sy,t,this.facing,this.walking); return; }
    if (look.copperfield) { drawCopperfield(ctx,sx,sy,t); return; }
    if (look.robotReporter) { drawRobotReporter(ctx,sx,sy,t); return; }
    if (look.robotBarber) { drawRobotBarber(ctx,sx,sy,t); return; }
    if (look.pet) { drawPet(ctx,sx,sy,t,look.pet,this.facing,this.walking); return; }
    const seated = ['reviewing', 'watching', 'sitting'].includes(this.activity);
    const back = facesAway(this.activity, this.backView);
    const walking = !look.portrait && !this.riding && (this.walking || this.activity === 'treadmill') && !seated;
    const stride = walking ? Math.sin(t * 9) : 0;
    const breath = look.portrait ? 0 : Math.sin(t * 1.7) * 0.15;
    const skin = look.counselBot ? look.shell : automaton ? '#d39348' : PAL.skin[look.skin ?? 0] || PAL.skin[0];
    const hair = PAL.hair[look.hair ?? 0] || PAL.hair[0];
    const eye = PAL.eyes[look.eye ?? 0] || PAL.eyes[0];
    // Formal wear from the wardrobe replaces the suit while equipped.
    const tux = look.formal === 'tuxedo', gown = look.formal === 'gown';
    const suit = tux ? '#141418' : (look.suit || PAL.navy);
    // shade() takes hex only, so every gown tone derives from the hex suit color.
    const gownBase = look.suit || PAL.navy;
    const gownColor = shade(gownBase, -0.08), gownLight = shade(gownBase, -0.01), gownDark = shade(gownBase, -0.28), gownSeam = shade(gownBase, 0.06);
    const shirt = tux ? '#f7f4ec' : (look.shirt || '#f3eee1');
    const tie = look.tie || PAL.burgundy;
    function headwear(){
      if(look.hardHat){
        const x=back?0:headX;
        round(x-9,-87,18,11,5,'#e49521');
        round(x-7,-87,14,9,5,'#ffd45a');
        round(x-1.8,-88,3.6,10,1,'#ea9a26');
        ellipse(x+1,-77,12,1.8,'#ffbc33');
        round(x+1,-84,6.5,6,2,'#33404a');
        ellipse(x+4.4,-81,2.1,2,'#fffed8');
        return;
      }
      if(!look.hat)return;
      const sun=look.hat==='sun',cap=look.hat==='cap';
      const felt=sun?'#dfb36d':cap?'#be583a':'#303d48';
      const x=back?0:headX;
      if (look.hat === 'cowboy') return cowboyHat(ctx,x);
      if (look.hat === 'wizard') return wizardHat(ctx,x,t);
      round(x-6.7,-85,13.4,9,cap?4:2,felt);
      if(!cap)round(x-6.8,-80,13.6,2.3,.5,sun?'#864829':'#bd804b');
      ellipse(x+(cap&&!back?3:0),-77,sun?13:cap?8:10,1.7,felt);
      if(cap&&!back)ellipse(x+1,-81,1.5,1.5,'#ffd49a');
    }
    const wig = !!look.wig;
    const style = look.hairStyle ?? 0;
    const beard = look.facialHair ?? 0;
    const face = look.faceShape ?? 0;
    const shoulder = look.silhouette === 'relaxed' ? 10.3 : look.silhouette === 'slim' ? 8.3 : 9.3;
    const waist = shoulder - 2.3;
    const skirt = look.outfit === 'skirt';
    const facing = this.facing === 0 ? 0 : 1;
    const headX = facing * 0.6;
    const lift = seated ? 18 * (this.seatProgress ?? 1) : walking ? Math.abs(stride) * 0.6 : breath;

    const poly = (points, color) => {
      ctx.fillStyle = color; ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath(); ctx.fill();
    };
    const ellipse = (x, y, rx, ry, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    };
    const line = (points, color, width = 1) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    };
    const round = (x, y, w, h, radius, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill();
    };

    ctx.save();
    ctx.translate(sx, sy);
    ellipse(0, 2, flying ? 25 : seated ? 14 : 12, 4.5, 'rgba(13,21,27,.28)');
    if (flying) ctx.translate(0,-11+Math.sin(t*3.2)*1.8);
    if (this.rise < 1) {
      ctx.beginPath(); ctx.rect(-40,-100,80,100); ctx.clip();
      ctx.translate(0, 70 * (1-this.rise) ** 2);
    }
    ctx.scale(this.facing < 0 ? -1 : 1, 1);
    if (seated && (look.previewSeat || this.activity === 'reviewing')) {
      round(-12, -39, 24, 27, 3, '#60452f');
      round(-12, -18, 24, 5, 2, '#89673f');
      line([[-10,-15],[-10,1]], '#3e342b', 2.2);
      line([[10,-15],[10,1]], '#3e342b', 2.2);
    }
    ctx.translate(0, lift);

    // A powdered wig replaces the hair entirely: tail and side rolls behind,
    // cap and frontal roll in front of the head.
    if (wig && !back) {
      round(-6.4,-77,13,22,[6,6,3,3],'#dcd8cc');
      for (const side of [-1,1]) { ellipse(side*6.6,-70,2.6,2,'#e6e2d8'); ellipse(side*6.8,-66,2.3,1.8,'#e6e2d8'); }
      poly([[-5,-65.5],[-1.5,-64],[-5,-62.5]],'#15151a'); poly([[5,-65.5],[1.5,-64],[5,-62.5]],'#15151a');
    }
    // Rear hair is attached to the skull and sits behind the shoulders.
    if (!wig && !back && [1, 8, 10, 11, 15].includes(style)) {
      const length = style === 8 ? 14 : 24;
      round(-6.4, -77, 13, length, [6,6,3,3], shade(hair, -0.06));
      if ([1, 15].includes(style)) {
        for (const side of [-1,1]) {
          ctx.fillStyle = hair; ctx.beginPath();
          ctx.moveTo(side * 4.8, -74);
          ctx.bezierCurveTo(side * 9, -69, side * 3, -64, side * 8, -59);
          ctx.bezierCurveTo(side * 10, -53, side * 3, -52, side * 4, -55);
          ctx.lineTo(side * 2.8,-68); ctx.closePath(); ctx.fill();
        }
      }
      if ([10, 11].includes(style)) {
        for (const x of [-5.2,-2.8,0,2.8,5.2]) {
          line([[x,-73],[x + Math.sin(x)*1.2,-64],[x + Math.sin(x+1)*1.5,-54]], shade(hair, x > 0 ? .07 : -.05), style === 10 ? 2.5 : 2.8);
          if (style === 10) for (let y=-70;y<-55;y+=3) line([[x-0.7,y],[x+0.7,y+1.3]], shade(hair,.14),.55);
        }
      }
    }
    if (!wig && !back && [2,9].includes(style)) {
      const rootY = style === 9 ? -77 : -69;
      const sway = walking ? stride * 1.4 : 0;
      // Curved taper grows from the back of the head; never a floating rectangle.
      ctx.fillStyle = shade(hair,-.025); ctx.beginPath();
      ctx.moveTo(-4.5,rootY-1);
      ctx.bezierCurveTo(-12,rootY-4,-11+sway,rootY+9,-8+sway,rootY+15);
      ctx.bezierCurveTo(-7+sway,rootY+19,-8+sway,rootY+22,-6+sway,rootY+22);
      ctx.bezierCurveTo(-11+sway,rootY+16,-4+sway,rootY+8,-4.5,rootY+2);
      ctx.closePath(); ctx.fill();
      ellipse(-5.3,rootY,2,1.2,'#b59458');
      line([[-7,rootY+2],[-8+sway,rootY+10],[-7+sway,rootY+17]], shade(hair,.12),.65);
    }
    if (!wig && !back && style === 3) ellipse(-4.3,-77,3.6,3.5,hair);
    if (!wig && !back && style === 15) ellipse(-4,-73,2.4,2.5,hair);

    // Legs articulate from the hip, with separate knee and shoe placement.
    // A skirt shows hosiery-toned legs; a gown covers them to the floor.
    if (flying) flyingBroom(ctx,t);
    if (gown) {
      if (seated) {
        for (const side of [-1,1]) round(side*8.2-2.8,-21,7.8,4,1.5,'#272b30');
        poly([[-waist,-37],[waist,-37],[waist+9,-28],[waist+9,-18.5],[-waist-9,-18.5],[-waist-9,-28]],gownColor);
        poly([[0,-37],[waist,-37],[waist+9,-28],[waist+9,-18.5],[0,-18.5]],gownLight);
        line([[-waist-9,-18.5],[waist+9,-18.5]],gownDark,.8);
      } else {
        for (const side of [-1,1]) round(side*4.4-2.8,-3,7.8,4,1.5,'#272b30');
        const sway = stride * 1.5;
        poly([[-waist,-37],[waist,-37],[waist+6+sway,-1.5],[-waist-6+sway,-1.5]],gownColor);
        poly([[0,-37],[waist,-37],[waist+6+sway,-1.5],[0+sway*.5,-1.5]],gownLight);
        line([[-waist-6+sway,-1.5],[waist+6+sway,-1.5]],gownDark,.8);
        line([[1,-34],[1.5+sway*.5,-4]],gownSeam,.5);
      }
    }
    if (back && !gown) {
      // From behind, the lower legs drop straight from the seat to the floor;
      // the bench the renderer draws in front hides most of them.
      for (const side of [-1,1]) {
        const hipX = side * 3.8;
        poly([[hipX-3.1,-36],[hipX+3.1,-36],[hipX+2.6,-lift-2],[hipX-2.6,-lift-2]], skirt ? shade(skin,-.07) : shade(suit,side < 0 ? -.17 : -.085));
        if(look.boots) boot(ctx,hipX,-lift);
        else round(hipX-2.8,-lift-3,5.6,3.5,1.5,'#272b30');
      }
    }
    for (const side of (gown || back) ? [] : [-1,1]) {
      const step = side * stride;
      const footY = flying ? -8 + side*2 : seated ? -lift : -Math.max(0, step) * 3.2;
      const hipX = side * 3.8;
      const kneeX = flying ? hipX+6 : side * (seated ? 7.5 : 4.1) + step * 1.5;
      const kneeY = flying ? -24 : seated ? -30 : -17;
      const footX = flying ? hipX-3 : side * (seated ? 8.2 : 4.4) + step * 2;
      poly([[hipX-3.1,-36],[hipX+3.1,-36],[kneeX+2.6,kneeY],[footX+2,footY-2],[footX-2.5,footY-2],[kneeX-2.8,kneeY]], skirt ? shade(skin,-.07) : shade(suit,side < 0 ? -.17 : -.085));
      if (!skirt) line([[hipX,-32],[kneeX,kneeY],[footX,footY-5]],tux ? '#2a2a33' : shade(suit,side < 0 ? -.10 : .015),tux ? .9 : .6);
      if(look.boots){boot(ctx,footX,footY);continue;}
      round(footX-2.8,footY-3,7.8,4,1.5,'#272b30');
      line([[footX-1.6,footY-2],[footX+3,footY-2]],'#515451',.6);
    }
    if (skirt && !gown) {
      // Pencil skirt: waistband, a slight flare at the hip, knee-length hem.
      round(-waist-.4,-38.5,waist*2+.8,2.2,.5,shade(suit,-.22));
      if (seated) {
        poly([[-waist-.2,-36.5],[waist+.2,-36.5],[waist+5,-30],[waist+4.6,-26],[-waist-4.6,-26],[-waist-5,-30]],shade(suit,-.1));
        poly([[0,-36.5],[waist+.2,-36.5],[waist+5,-30],[waist+4.6,-26],[0,-26]],shade(suit,-.02));
        line([[-waist-4.8,-26],[waist+4.8,-26]],shade(suit,-.25),.8);
      } else {
        const hem = -16, lead = stride * .5;
        poly([[-waist-.2,-36.5],[waist+.2,-36.5],[waist+1.1,-28],[waist+.6+lead,hem],[-waist-.6+lead,hem],[-waist-1.1,-28]],shade(suit,-.1));
        poly([[0,-36.5],[waist+.2,-36.5],[waist+1.1,-28],[waist+.6+lead,hem],[lead*.5,hem]],shade(suit,-.02));
        line([[0,-34],[lead*.5,hem]],shade(suit,-.16),.5);
        line([[-waist-.8+lead,hem],[waist+.8+lead,hem]],shade(suit,-.25),.8);
      }
    }

    if (back && gown) {
      // Open back: bare shoulders above the bodice, then the gown's back panel.
      poly([[-shoulder+1,-61],[shoulder-1,-61],[shoulder-2,-52],[-shoulder+2,-52]],skin);
      poly([[-shoulder+1.4,-53],[shoulder-1.4,-53],[waist+1,-36],[-waist-1,-36]],gownColor);
      poly([[0,-53],[shoulder-1.4,-53],[waist+1,-36],[0,-36]],gownLight);
      line([[0,-52],[0,-37]],gownDark,.6);
      line([[-shoulder+2,-53],[-shoulder+3,-61]],gownColor,.8); line([[shoulder-2,-53],[shoulder-3,-61]],gownColor,.8);
      line([[-waist-1,-36.5],[waist+1,-36.5]],gownDark,.6);
    } else if (back) {
      // The back of the jacket: shoulders, a centre seam, shoulder seams and the hem.
      poly([[-4.5,-62],[-shoulder,-58],[-shoulder+.8,-49],[-waist,-36],[-waist-1,-32],[waist+1,-32],[waist,-36],[shoulder-.8,-49],[shoulder,-58],[4.5,-62]],suit);
      poly([[-4.5,-62],[-shoulder,-58],[-shoulder+.8,-49],[-waist,-36],[-waist-1,-32],[0,-32],[0,-62]],shade(suit,-.08));
      poly([[0,-62],[4.5,-62],[shoulder,-58],[shoulder-2,-50],[0,-52]],shade(suit,.05));
      line([[0,-60],[0,-33]],shade(suit,-.22),.7);
      line([[-shoulder+1,-57.5],[-5,-61]],shade(suit,.12),.6); line([[shoulder-1,-57.5],[5,-61]],shade(suit,.12),.6);
      line([[-waist-1,-32],[waist+1,-32]],shade(suit,-.25),.6);
    } else if (gown) {
      // Décolletage, then a fitted bodice with thin straps. No jacket or tie.
      poly([[-shoulder+1,-61],[shoulder-1,-61],[shoulder-2,-56],[-shoulder+2,-56]],skin);
      poly([[-shoulder+1.4,-57],[shoulder-1.4,-57],[waist+1,-36],[-waist-1,-36]],gownColor);
      poly([[0,-57],[shoulder-1.4,-57],[waist+1,-36],[0,-36]],gownLight);
      line([[-shoulder+2,-57],[-shoulder+3,-61]],gownColor,.8); line([[shoulder-2,-57],[shoulder-3,-61]],gownColor,.8);
      line([[-waist-1,-36.5],[waist+1,-36.5]],gownDark,.6);
    } else if (look.workwear) {
      const mining=look.workwear==='mining';
      const vest=mining?'#d9662e':'#b27a47', tape=mining?'#f7efb0':'#f6cd84';
      poly([[-4,-62],[-shoulder,-58],[-waist-1,-33],[waist+1,-33],[shoulder,-58],[4,-62]],vest);
      poly([[-4,-61],[0,-52],[4,-61]],shirt);
      line([[0,-52],[0,-34]],shade(vest,-.45),.8);
      for(const s of [-1,1]){
        line([[s*5,-60],[s*5.5,-44]],tape,1.7);
        round(s*4.6-2.8,-53,5.6,6.5,1,shade(vest,-.27));
        round(s*4.6-2.8,-53,5.6,1.8,.3,shade(vest,.1));
        ellipse(s*4.6,-52,0.5,0.5,tape);
      }
      round(-waist-1,-43,waist*2+2,2,0,tape);
      round(-waist-1,-36,waist*2+2,3,1,'#332d29');
      round(-2.4,-36,4.8,3,.6,'#d3a761');
      if(mining){
        line([[-6,-52],[-6,-59]],'#253744',1);
        round(-7.5,-52,5.2,8,1,'#253744');
        round(-6.5,-50,3.2,2,.4,'#8ee2d3');
      }
    } else {
      // Jacket shoulders taper into the waist. The shirt is a real inset layer.
      poly([[-4.5,-62],[-shoulder,-58],[-shoulder+.8,-49],[-waist,-36],[-waist-1,-32],[0,-33],[waist+1,-32],[waist,-36],[shoulder-.8,-49],[shoulder,-58],[4.5,-62]],suit);
      poly([[-shoulder,-58],[-4,-58],[-1,-42],[-2,-33],[-waist-1,-32],[-waist,-44]],shade(suit,-.13));
      poly([[4,-59],[shoulder,-57],[waist,-42],[waist+1,-32],[1,-34],[1,-47]],shade(suit,.07));
      poly([[-3.7,-61],[3.7,-61],[2.4,-42],[-2.4,-42]],shirt);
      poly([[-2.8,-60],[0,-57],[-2.1,-54],[-4.5,-60]],shade(shirt,-.1));
      poly([[2.8,-60],[0,-57],[2.1,-54],[4.5,-60]],shade(shirt,.025));
      if (tux) {
        // Bow tie, shirt studs and satin lapels.
        poly([[-3.2,-57.6],[-.4,-56.3],[-3.2,-55]],'#111115'); poly([[3.2,-57.6],[.4,-56.3],[3.2,-55]],'#111115');
        round(-.8,-57.1,1.6,1.6,.4,'#1c1c22');
        for (const y of [-52,-49,-46]) ellipse(0,y,.55,.55,'#e9e4d6');
        poly([[-4,-62],[-7,-57],[-4.5,-53],[-5.5,-51],[-1.5,-43],[-2,-53]],'#2a2a33');
        poly([[4,-62],[7,-57],[4.5,-53],[5.5,-51],[1.5,-43],[2,-53]],'#30303a');
        line([[-6.2,-56],[-2.6,-46]],'#ffffff22',.6); line([[6.2,-56],[2.6,-46]],'#ffffff22',.6);
      } else {
        if(look.cut!=null) silk(ctx,look);
        else if(look.bolo) bolo(ctx);
        else {
          poly([[-1.1,-56],[1.2,-56],[1.7,-44],[0,-42],[-1.7,-44]],tie);
          poly([[-1.4,-58],[1.4,-58],[1,-55],[-1,-55]],shade(tie,-.08));
        }
        poly([[-4,-62],[-7,-57],[-4.5,-53],[-5.5,-51],[-1.5,-43],[-2,-53]],shade(suit,.15));
        poly([[4,-62],[7,-57],[4.5,-53],[5.5,-51],[1.5,-43],[2,-53]],shade(suit,.19));
      }
      line([[.7,-42],[.7,-35]],shade(suit,-.15),.75);
      ellipse(.7,-39,.65,.65,'#b8ada0');
      line([[4.6,-48],[7.3,-48]],shade(suit,-.2),.65);
      poly([[5,-49],[6,-50.3],[7,-49]],look.pocketSquare || shirt);
      if (look.pocketSquare) poly([[4.6,-49],[5.6,-50.8],[6.6,-49.6],[7.5,-49]],look.pocketSquare);
      line([[-6,-38],[-3,-38]],shade(suit,-.22),.65);
    }
    if (automaton) {
      // Knee breeches and stockings, a brocade waistcoat and folded linen stock.
      for(const s of [-1,1]){
        round(s*4.3-2,-17,4,13,1,'#e7dabe');
        round(s*4.3-2.6,-19,5.2,3,1,'#ba8040');
        round(s*4.3-1.4,-3.6,3,1.8,.3,'#edbc60');
        poly([[s*7,-44],[s*11,-21],[s*6,-23],[s*2,-37]],suit);
        line([[s*5,-54],[s*4.7,-39],[s*8,-24]],'#c99d56',.95);
        for (const y of [-53,-49,-45,-41,-37]) ellipse(s*6,y,1,1,'#f5c261');
      }
      poly([[-4,-55],[4,-55],[3.3,-33],[0,-35],[-3.3,-33]],'#bc8644');
      for(const y of [-48,-44,-40,-37])ellipse(0,y,.8,.8,'#ffdf94');
      round(-4,-62,8,4,1,'#fdf1d5');
      poly([[-2,-59],[-4,-48],[0,-50],[4,-48],[2,-59]],shirt);
      line([[0,-58],[1,-51]],'#b1a797',.8);
    }
    if (look.necklace && !back) {
      for (let i = 0; i < 7; i++) {
        const x = -3.6 + i * 1.2, y = -59.6 + Math.sin(i / 6 * Math.PI) * 2.2;
        ellipse(x+.2,y+.3,.8,.8,'#00000033'); ellipse(x,y,.8,.8,look.necklace);
      }
    }

    if (look.robotCrew) {
      drawCrew(ctx,look,seated,t,this.speechLeft>0);
      ctx.restore();
      return;
    }
    // Arms, cuffs and hands are separate tapered shapes, with a restrained swing.
    for (const side of [-1,1]) {
      if (back) {
        // Upper arms hang at the sides; the forearms angle forward into the lap,
        // so only a sliver of each hand shows past the hip.
        const elbowX = side * (shoulder + 1.7), handX = side * (waist + 1.6), handY = -37;
        poly([[side*(shoulder-1),-58],[side*(shoulder+2),-56],[elbowX+side*1.5,-45],[handX+side*1.6,handY],[handX-side*1.8,handY+1],[elbowX-side*2,-45]],gown ? shade(skin,side < 0 ? -.05 : .02) : shade(suit,side < 0 ? -.09 : -.02));
        ellipse(handX,handY+1.8,1.5,1.3,shade(skin,-.05));
        continue;
      }
      if(side===1&&(this.activity==='fishing' || flying)){
        const grip=flying?-38:this.gripY,elbow=shoulder+2;
        const sleeve=gown?skin:suit;
        poly([[shoulder-1,-58],[shoulder+2,-56],[elbow+2,-44],[elbow-2,-42]],sleeve);
        poly([[elbow-1.9,-46],[17.9,grip-2],[18.6,grip+1.6],[elbow-1.6,-42]],shade(sleeve,.12));
        if(!gown)line([[18,grip-1.7],[18.6,grip+1.6]],shirt,1.35);
        ellipse(20,grip,2.4,2.1,skin);
        line([[19,grip-.8],[21,grip-.4]],shade(skin,-.17),.6);
        continue;
      }
      const swing = walking ? -side * stride * 2.8 : 0;
      const elbowX = side * (shoulder + 1.7);
      const handX = seated ? side * 6 : side * (shoulder + 1.1) + swing * .45;
      const handY = seated ? -36 : -35 + swing;
      poly([[side*(shoulder-1),-58],[side*(shoulder+2),-56],[elbowX+side*1.5,-45],[handX+side*1.6,handY],[handX-side*1.8,handY+1],[elbowX-side*2,-45]],gown ? shade(skin,side < 0 ? -.05 : .02) : shade(suit,side < 0 ? -.075 : .025));
      if (!gown) line([[handX-1.4,handY],[handX+1.5,handY]],shirt,1.5);
      if (look.watch && side < 0) { round(handX-2.2,handY-.2,4.4,1.6,.5,look.watch); ellipse(handX,handY+.6,1,1,'#efe6c8'); }
      ellipse(handX,handY+2.2,1.8,3,skin);
      line([[handX+.8,handY+1],[handX+.8,handY+3]],shade(skin,-.13),.5);
    }

    if (look.counselBot) {
      drawCounselHead(ctx,look.counselBot);
      ctx.restore();
      return;
    }
    if (back) {
      // Back view: nape, the collar around it, the skull, then the hair mass in
      // the character's colour. No face: the figure looks into the scene.
      round(-2,-66,4,6,1.5,shade(skin,-.09));
      if (!gown) {
        poly([[-4.2,-63.4],[4.2,-63.4],[3.6,-60.6],[-3.6,-60.6]],shirt);
        poly([[-5.2,-62.4],[5.2,-62.4],[4.2,-59.8],[-4.2,-59.8]],shade(suit,tux ? .12 : -.2));
      }
      ellipse(-5,-70.2,1.1,2.2,shade(skin,-.065)); ellipse(5,-70.2,1.1,2.2,skin);
      ctx.fillStyle = skin; ctx.beginPath();
      ctx.moveTo(-4.8,-74.8);
      ctx.bezierCurveTo(-4.8,-79,4.8,-79,4.8,-74.8);
      ctx.lineTo(4.6,-68.2);
      ctx.quadraticCurveTo(3.4,-64.8,0,-64.6);
      ctx.quadraticCurveTo(-3.4,-64.8,-4.6,-68.2);
      ctx.closePath(); ctx.fill();
      poly([[2.5,-74],[4.6,-71],[4.4,-68],[2.2,-65.2],[.5,-65],[1.4,-69]],shade(skin,-.07));
      if (wig) {
        // The wig from behind: the queue down the back, side rolls and its black bow.
        round(-6.4,-77,13,22,[6,6,3,3],'#dcd8cc');
        round(-5.6,-80.5,11.2,9,[4,4,2,2],'#e8e4da');
        for (const side of [-1,1]) { ellipse(side*6.6,-70,2.6,2,'#e6e2d8'); ellipse(side*6.8,-66,2.3,1.8,'#e6e2d8'); }
        poly([[-3.5,-58.5],[0,-57],[-3.5,-55.5]],'#15151a'); poly([[3.5,-58.5],[0,-57],[3.5,-55.5]],'#15151a'); ellipse(0,-57,.9,.9,'#15151a');
      } else if (style === 5) {
        // Bald: the scalp with a soft highlight.
        ellipse(0,-76.5,2.6,1.3,shade(skin,.07));
      } else {
        const long = [1,10,11,15].includes(style), bob = style === 8;
        const crop = [6,14].includes(style), curly = [4,12].includes(style);
        // Hair that hangs down the back sits over the collar and the jacket.
        if (long || bob) {
          round(-6.4,-77,13,bob ? 13 : 24,[6,6,4,4],shade(hair,-.06));
          if ([1,15].includes(style)) for (const x of [-4.2,-1.4,1.4,4.2]) line([[x,-70],[x+Math.sin(x)*1.2,-61],[x,-54]],shade(hair,x > 0 ? .08 : -.04),.7);
          if ([10,11].includes(style)) for (const x of [-5.2,-2.8,0,2.8,5.2]) {
            line([[x,-73],[x + Math.sin(x)*1.2,-64],[x + Math.sin(x+1)*1.5,-54]], shade(hair, x > 0 ? .07 : -.05), style === 10 ? 2.5 : 2.8);
            if (style === 10) for (let y=-70;y<-55;y+=3) line([[x-0.7,y],[x+0.7,y+1.3]], shade(hair,.14),.55);
          }
        }
        if ([2,9].includes(style)) {
          // Ponytail: tied at the crown or the nape, the tail falls straight down.
          const rootY = style === 9 ? -77 : -68;
          poly([[-2.4,rootY],[2.4,rootY],[3.2,rootY+16],[-2.2,rootY+16]],shade(hair,-.025));
          line([[0,rootY+2],[.6,rootY+14]],shade(hair,.12),.6);
        }
        // The cap of hair over the skull, down to the nape.
        const nape = crop ? -68.5 : -66.5, crown = crop ? -79.4 : -80.4;
        ctx.fillStyle = hair; ctx.beginPath();
        ctx.moveTo(-5.2,-72);
        ctx.lineTo(-5.3,-75.5);
        ctx.bezierCurveTo(-4.8,crown,4.8,crown,5.3,-75.5);
        ctx.lineTo(5.2,-72);
        ctx.quadraticCurveTo(4,nape+.4,0,nape);
        ctx.quadraticCurveTo(-4,nape+.4,-5.2,-72);
        ctx.closePath(); ctx.fill();
        line([[-3,-78.6],[0,-79.4],[3,-78.6]],shade(hair,.14),.5);
        if (curly) for (let i=0;i<7;i++) { const a = Math.PI*(1+i/6); ellipse(Math.cos(a)*5.3,-75+Math.sin(a)*4.6,style===4?2.1:1.5,style===4?2.3:1.5,shade(hair,(i%3)*.03)); }
        if ([2,9].includes(style)) ellipse(0,style === 9 ? -77 : -68,2,1.2,'#b59458');
        if (style === 3) { ellipse(0,-76.5,3.6,3.3,hair); ellipse(1,-77.5,1.6,1.2,shade(hair,.12)); }
        if (style === 15) ellipse(0,-73.5,2.4,2.3,hair);
        if ([10,11].includes(style)) for (const x of [-3,-1,1,3]) line([[x,-78],[x*.9,-72]],shade(hair,.13),.65);
      }
      headwear();
      if (look.earrings) for (const side of [-1,1]) ellipse(side*5.3,-67.4,.6,.6,look.earrings);
      ctx.restore();
      return;
    }

    // Neck and jaw give the face a distinct silhouette instead of a round mask.
    round(-2,-66,4,6,1.5,shade(skin,-.09));
    ellipse(headX-5,-70.2,1.1,2.2,shade(skin,-.065));
    ellipse(headX+5,-70.2,1.1,2.2,skin);
    const jaw = face === 1 ? 4 : face === 2 ? 4.5 : 3.1;
    ctx.fillStyle = skin; ctx.beginPath();
    ctx.moveTo(headX-4.8,-74.8);
    ctx.bezierCurveTo(headX-4.8,-79,headX+4.8,-79,headX+4.8,-74.8);
    ctx.lineTo(headX+4.6,-68.5);
    ctx.quadraticCurveTo(headX+jaw,-64.7,headX+1,-64.4);
    ctx.lineTo(headX-1,-64.4);
    ctx.quadraticCurveTo(headX-jaw,-64.7,headX-4.6,-68.5);
    ctx.closePath(); ctx.fill();
    poly([[headX+3.5,-74],[headX+4.6,-71],[headX+4.3,-68],[headX+jaw*.7,-65],[headX+1.3,-65.2],[headX+2.7,-69]],shade(skin,-.07));
    ellipse(headX-2.8,-68.4,1.3,.6,shade(skin,.022));

    // Narrow almond eyes: subtle sclera, colored iris, pupil, lid and brow.
    for (const side of [-1,1]) {
      const x = headX + side * 2.05 + facing * .25;
      const width = side < 0 && facing ? 1.35 : 1.55;
      ellipse(x,-71.9,width,.69,'#ede8df');
      ellipse(x+facing*.25,-71.9,.61,.69,eye);
      ellipse(x+facing*.3,-71.9,.27,.48,'#20292b');
      ellipse(x+facing*.3-.17,-72.15,.14,.16,'#faf6ed');
      line([[x-width,-72],[x-.4,-72.57],[x+.6,-72.5],[x+width,-72]],shade(skin,-.26),.5);
      line([[x-width,-74],[x-.1,-74.3],[x+width*.8,-74]],hair,.65);
    }
    line([[headX+.4,-71],[headX+1,-68.6],[headX+.1,-68.3]],shade(skin,-.18),.55);
    line([[headX-1.25,-66.8],[headX+.3,-66.55],[headX+1.55,-66.9]],shade(skin,-.22),.65);
    line([[headX-.6,-66.05],[headX+.8,-66.05]],shade(skin,.06),.5);

    // Facial hair follows jaw contours, keeping lips and the nose readable.
    if ([1,4,5].includes(beard)) {
      ctx.save(); ctx.globalAlpha = beard === 1 ? .25 : .9;
      poly([[headX-4.4,-69.1],[headX-2.7,-67.9],[headX-1.8,-66],[headX+1.8,-66],[headX+2.7,-67.9],[headX+4.4,-69.1],[headX+4,-65.3],[headX+(beard===5?2.8:1.5),beard===5?-60.6:-64],[headX-(beard===5?2.8:1.5),beard===5?-60.6:-64],[headX-4,-65.3]],hair);
      ctx.restore();
      if (beard === 5) for (const x of [-2,0,2]) line([[headX+x,-65],[headX+x*.8,-61.6]],shade(hair,.10),.5);
    }
    if ([2,4,5,6].includes(beard)) {
      poly([[headX,-68],[headX-1.6,-68],[headX-3,-66.7],[headX-1,-67],[headX,-67.3],[headX+1,-67],[headX+3,-66.7],[headX+1.6,-68]],hair);
    }
    if ([3,6].includes(beard)) poly([[headX-1.5,-66],[headX+1.5,-66],[headX+1.8,-63],[headX,-62.2],[headX-1.8,-63]],hair);

    // Front hair: distinct original silhouettes; scalp/face remain visible.
    if (wig) {
      round(headX-5.4,-80.5,10.8,7,[4,4,2,2],'#e8e4da');
      ellipse(headX,-78.5,5.2,2.2,'#f0ece2');
      for (const side of [-1,1]) { ellipse(headX+side*5.6,-72.5,2.4,1.9,'#ebe7dd'); ellipse(headX+side*5.8,-69,2.2,1.7,'#e6e2d8'); }
      line([[headX-4,-77.5],[headX+4,-77.5]],'#d2cdc0',.5);
    } else if (style !== 5) {
      const short = style === 6;
      ctx.fillStyle = hair; ctx.beginPath();
      ctx.moveTo(headX-5,-70.5);
      ctx.lineTo(headX-5.2,-75.5);
      ctx.bezierCurveTo(headX-4.7,short?-79:-80,headX+4.5,short?-79:-80,headX+5.1,-75.5);
      ctx.lineTo(headX+4.8,-70.5); ctx.lineTo(headX+3.6,-74.5);
      ctx.quadraticCurveTo(headX+.8,-75.1,headX-1.5,-75.2);
      ctx.lineTo(headX-3.5,-73.9); ctx.closePath(); ctx.fill();
      if ([0,7,13,14].includes(style)) {
        const drop = style === 13 ? -71.7 : -74.5;
        poly([[headX-4.7,-76],[headX-2,-79.3],[headX+4.4,-77],[headX+4.2,drop],[headX+1.3,-74.8],[headX-2.4,-75.3]],shade(hair,.055));
        line([[headX-2.7,-78],[headX-.6,-76.6],[headX+2.7,drop-.7]],shade(hair,.15),.5);
      }
      if ([4,12,14].includes(style)) {
        for (let i=0;i<7;i++) {
          const x = headX-4.5+i*1.5;
          const y = -77.2-Math.sin(i/6*Math.PI)*(style===4?3.1:1.5);
          ellipse(x,y,style===4?2.1:1.5,style===4?2.5:1.6,shade(hair,(i%3)*.03));
        }
      }
      if ([1,8,15].includes(style)) line([[headX-.5,-78],[headX-1.3,-75.5],[headX-3.5,-73.6]],shade(hair,.16),.55);
      if ([10,11].includes(style)) for (const x of [-3,-1,1,3]) line([[headX+x,-77],[headX+x*.8,-75]],shade(hair,.13),.65);
      if (style===7) for (const x of [-2,0,2]) line([[headX+x,-75.4],[headX+x-1,-77.7]],shade(hair,.13),.6);
    }
    if(automaton){
      round(headX-5,-73.8,10,4.3,1.6,'#3b2818');
      for(const side of [-1,1]){
        const x=headX+side*2.4;
        ellipse(x,-71.7,1.8,1.8,'#f4bd66');
        ellipse(x,-71.7,1.3,1.3,'#133136');
        ellipse(x,-71.7,.9,.9,'#8afffa');
        line([[x+side*1.4,-69.3],[x,-68],[x,-66]],'#805121',.75);
      }
      round(headX-1.6,-67.5,3.2,1.1,.5,'#342013');
    }else if(look.portrait==='bharara'){
      // Close-cut greying temples and a small enamel lapel pin.
      for(const s of [-1,1]){
        poly([[headX+s*5,-76],[headX+s*4.9,-71],[headX+s*3.7,-74.6]],'#adb0aa');
        line([[headX+s*4.5,-76],[headX+s*2.8,-77]],'#6f736f',.75);
        line([[headX+s*3,-70],[headX+s*2,-69.9]],'#935f40',.4);
      }
      ellipse(6.5,-55,1.1,1.1,'#e7ba62');
      ellipse(6.5,-55,.55,.55,'#932834');
    }
    if (look.earrings) {
      for (const side of [-1,1]) {
        line([[headX+side*5.1,-69.4],[headX+side*5.3,-67.4]],look.earrings,.6);
        ellipse(headX+side*5.3,-66.6,.8,.8,look.earrings);
      }
    }
    headwear();
    if (look.sunglasses === 'vegas') vegasShades(ctx,headX,t);
    else if (look.sunglasses) {
      const lens=look.sunglasses==='amber'?'#a96423':look.sunglasses==='mirror'?'#6cb3d1':'#1a1c20';
      if(look.sunglasses==='mirror')round(headX-4.6,-73.5,9.2,2.5,1,lens);
      for (const x of [-2.1,2.1]) { round(headX+x-1.9,-73.3,3.8,2.7,.9,lens); line([[headX+x-1.2,-72.7],[headX+x-.2,-72.7]],'#ffffff55',.5); }
      line([[headX-.4,-72.4],[headX+.4,-72.4]],'#1a1c20',.6);
      line([[headX-3.9,-72.2],[headX-5,-72.6]],'#1a1c20',.6);
    } else if (look.glasses) {
      ctx.strokeStyle = '#3b3f3d'; ctx.lineWidth = .55;
      for (const x of [-2.1,2.1]) { ctx.beginPath(); ctx.roundRect(headX+x-1.75,-73,3.5,2.2,.7); ctx.stroke(); }
      line([[headX-.4,-72.4],[headX+.4,-72.4]],'#3b3f3d',.5);
      line([[headX-3.9,-72.2],[headX-5,-72.6]],'#3b3f3d',.5);
    }
    if (look.badge) {
      poly([[-6,-53],[-3,-53],[-3.2,-50],[-4.5,-49],[-5.8,-50]],'#cfaf5c');
      ellipse(-4.5,-51.5,.65,.65,'#f1dfac');
    }
    if (isPlayer && !seated && !flying && this.activity!=='fishing') {
      const handY = -35 + (walking ? -stride*2.8 : 0);
      line([[shoulder+.1,handY+5],[shoulder+.1,handY+3],[shoulder+4.3,handY+3],[shoulder+4.3,handY+5]],'#594c38',1);
      if(look.monogram) luxuryCase(ctx,shoulder-3,handY,look.initials,this.facing<0);
      else {
        round(shoulder-2,handY+5,11,8.5,1.2,look.briefcase || '#694c35');
        line([[shoulder-1,handY+7],[shoulder+8,handY+7]],'#aa8453',.7);
        round(shoulder+2.8,handY+7,1.6,1.5,.3,'#d1b572');
      }
    } else if (isPlayer && this.activity === 'reviewing') {
      poly([[-11,-35],[8,-35],[12,-27],[-8,-27]],PAL.parchment);
      for (let i=0;i<3;i++) line([[-7+i,-33+i*1.5],[7+i,-33+i*1.5]],'#8b8a7f',.55);
    }
    ctx.restore();
  }
}
