// The same 80-unit chassis as the butler and S.T.E.N.O. Hair, faceplates and
// collars carry the individual silhouettes at the scale of the courtroom.
import { shade } from '../engine/palette.js';
import { line, rounded, oval, polygon, drawJudgeChair } from './robots.js';

const models = {
  Barrett:   { shell: '#e8d8b7', hair: '#ac723d', pearls: 2, width: .96, smile: 1.1 },
  Gorsuch:   { shell: '#cdd9df', hair: '#e7e6dc', tie: '#9aabc3', width: .97, smile: .35 },
  Sotomayor: { shell: '#dcb48c', hair: '#292332', drop: true, width: 1.07, smile: 1.3 },
  Thomas:    { shell: '#af7957', hair: '#bdbab0', tie: '#b84446', stripe: '#6190be', glasses: '#24232b', width: 1.1, smile: 1 },
  Roberts:   { shell: '#d9d3bc', hair: '#a5abb3', tie: '#bb3840', width: 1, smile: .65 },
  Alito:     { shell: '#d2c9b4', hair: '#666774', tie: '#a43141', stripe: '#e6c3ac', width: 1, smile: .15 },
  Kagan:     { shell: '#e6c6a2', hair: '#81442e', pearls: 1, width: 1.04, smile: 1.2 },
  Kavanaugh: { shell: '#debea9', hair: '#51322a', tie: '#38669f', width: 1.05, smile: .95 },
  Jackson:   { shell: '#b57d59', hair: '#282333', pearls: 3, glasses: '#87492e', width: 1, smile: 1.25 },
  Ginsburg:  { shell: '#ded7bc', hair:'#81797a', glasses:'#392337', lace:true, pearls:1, width:.91, smile:.45 },
  Scalia:    { shell: '#c8ac91', hair:'#322f34', tie:'#9a2736', stripe:'#edb353', width:1.17, smile:.7 },
  Kennedy:   { shell: '#dec4a9', hair: '#97958b', wire: '#b48645', tie: '#213e64', stripe: '#96bdd7', width: 1.03, smile: .1 },
  Breyer:    { shell: '#e3c4a0', hair: '#969aa2', tie: '#dc5341', check: '#ffd089', shirt: '#c4e1f6', width: .93, smile: 1.25 },
  Stevens:   { shell: '#e4d4ba', hair: '#f5f3e8', bow: '#a44130', width: 1.06, smile: .5 },
};

const sides = [-1, 1];
const dark = '#111a27', silk = '#293445', trim = '#465364', pearl = '#fff1d7';

// Standing silhouettes end at the soles. Robes stop above the shin joints.
function legs(ctx, stride = 0, legOffset = 0) {
  oval(ctx, 0, 1.5, 14, 4, '#0b162649');
  for (const side of sides) {
    // The boot on the returning leg clears the floor as the planted foot
    // moves back. The knee joint remains hidden under the robe.
    ctx.save();
    if(side>0)ctx.translate(legOffset,0);
    const step = side * stride;
    ctx.translate(2.6 * step, -Math.max(0, step) * 3);
    const x = 4.6 * side;
    rounded(ctx, x-2.6, -29, 5.2, 27, 2, dark);
    rounded(ctx, x-2.1, -13, 4.2, 8, 1, '#596a78');
    rounded(ctx, x-1.8, -12.5, 1.5, 6, .6, '#96a8af');
    rounded(ctx, x-2.6, -8, 5.2, 1.4, .5, '#202e3e');
    rounded(ctx, x-4+side, -4.7, 8, 5, 1.6, '#101a24');
    line(ctx, [[x-2+side,-3],[x+2+side,-3]], '#4c5862', .8);
    ctx.restore();
  }
}

function bowTie(ctx, color) {
  for (const s of sides) {
    polygon(ctx,[[0,-58.5],[s*4.4,-60.5],[s*4.7,-58],[s*4.4,-55.5],[0,-57.2]],color);
    line(ctx,[[s*1,-57.8],[s*3.6,-57.1]],shade(color,-.16),.65);
    // A curl and a brass dot suggest the paisley at portrait scale.
    line(ctx,[[s*2,-58.4],[s*3.5,-59.1],[s*3.7,-58.3]],'#283957',.7);
    oval(ctx,s*3.5,-56.7,.45,.45,'#f2b35f');
  }
  rounded(ctx,-1.05,-59,2.1,2.4,.6,shade(color,-.18));
  rounded(ctx,-.85,-59,1.7,1.95,.5,shade(color,.09));
}

function robe(ctx, m, seated, stride = 0, armOffset = 0) {
  const hem = seated ? -24 : -12;
  const shoulder = m.width * 9.4;
  polygon(ctx, [[-4,-62],[-shoulder,-58],[-8.6,-42],[-12,hem],[0,hem+.8],[12,hem],
    [8.6,-42],[shoulder,-58],[4,-62]], dark);
  for (const s of sides) {
    polygon(ctx, [[s*4,-60],[s*shoulder,-58],[s*8,-42],[s*11.4,hem-.6],[s*7,hem]], s<0 ? silk : '#1e2939');
    polygon(ctx, [[s*3,-53],[s*6,hem],[s*2,hem+.3]], s<0 ? '#263345' : '#1b2534');
    line(ctx, [[s*6.6,-56],[s*6.3,-42],[s*8.2,hem-1]], '#394456', .65);
    line(ctx, [[s*2,-52],[s*3,hem-1]], '#344152', .55);
    // Roomy sleeves and light cuffs echo the office robots' hands.
    ctx.save();
    ctx.scale(s, 1);
    if(s>0)ctx.translate(armOffset,0);
    if (stride) {
      ctx.translate(shoulder, -58);
      ctx.rotate(stride * .14);
      ctx.translate(-shoulder, 58);
    }
    const hand = seated ? [7.3,-43.8] : [12.7,-30.7];
    const sleeve = seated
      ? [[shoulder-1,-58.5],[shoulder+2,-56],[15,-44],[14,-40],[9,-40],[8.6,-47],[10.2,-48],[7.5,-54]]
      : [[shoulder-1,-58.5],[shoulder+2,-56],[14.4,-46],[16.4,-34],[9.8,-33],[9.4,-45],[7.5,-54]];
    polygon(ctx, sleeve, s<0 ? '#202c3b' : '#192434');
    line(ctx, [[shoulder,-57],[12.4,-46],seated ? [12.8,-43.8] : [13.8,-36]], trim, .85);
    const [x,y] = hand;
    if (seated) {
      line(ctx, [[9.8,-46],[10.3,-41.8]], '#d8ddda', 1.4);
      oval(ctx, x, y, 3.3, 2.2, '#afbec1');
      oval(ctx, x-.6, y-.6, 2.7, 1.5, '#e8eee6');
    } else {
      line(ctx, [[10.8,-33.3],[14.8,-34]], '#d8ddda', 1.6);
      rounded(ctx, x-2.1, y-2.3, 4.5, 6.1, 2, '#a4b1b7');
      rounded(ctx, x-1.5, y-1.9, 3.5, 4.7, 1.4, '#e4ebe6');
      oval(ctx, x-1.9, y-.6, 1, 1.7, '#bdc8c6');
      line(ctx, [[x-1,y+.6],[x+1.7,y+.4]], '#889aa1', .55);
    }
    ctx.restore();
  }
  line(ctx, [[0,-53],[0,hem-.2]], '#465060', .6);
  // Neck joint, collar and tie or pearls stay readable above the desktop.
  rounded(ctx,-2.6,-67,5.2,8,1,'#667984');
  rounded(ctx,-1.6,-66,2.2,6,.5,'#c3cdc8');
  line(ctx,[[-2.4,-62.2],[2.4,-62.2]],'#344252',1);
  if (m.tie || m.bow) {
    polygon(ctx,[[-4.9,-61.8],[0,-59.2],[4.9,-61.8],[0,-50.4]],m.shirt || '#f9f2e3');
  }
  if (m.tie) {
    polygon(ctx,[[-1.35,-59],[1.35,-59],[.83,-56.9],[1.6,-53.5],[0,-51],[-1.6,-53.5],[-.83,-56.9]],m.tie);
    if (m.stripe) for (const y of [-56,-54]) line(ctx,[[-1,y+1],[1,y]],m.stripe,.65);
    if (m.check) for (const y of [-56,-54]) {
      line(ctx,[[-1,y+1.3],[1,y]],m.check,.36);
      line(ctx,[[1,y+1.3],[-1,y]],m.check,.36);
    }
    line(ctx,[[-.7,-57],[.7,-57]],shade(m.tie,-.15),.5);
  } else if (m.bow) {
    oval(ctx,0,-53.8,.55,.55,'#c4bba6');
  } else if(m.lace) {
    for(let i=-6;i<=6;i++){
      const x=i*1.22, y=-49-Math.abs(i)*1.35;
      line(ctx,[[i*.78,-61],[x,y]],pearl,1.55);
      oval(ctx,x,y,1.15,1.16,'#fffcf5');
      oval(ctx,x*.9,y-2,.42,.42,'#957c64');
    }
    oval(ctx,0,-59,1.8,1.8,'#f2bc65');
  } else {
    polygon(ctx,[[-5,-62],[0,-60],[5,-62],[0,-53.5]],m.pearls===2 ? '#c4d9ec' : '#141c29');
    for (let row=0;row<m.pearls;row++) {
      for (let i=-4;i<=4;i++) {
        const y = -58.2 + row*1.8 - i*i*.165;
        oval(ctx,i*(1.18+row*.16),y,.76,.76,m.pearls===3 && row===1 ? '#edb964' : pearl);
      }
    }
  }
  for (const s of sides) {
    polygon(ctx,[[s*5,-62.1],[s*shoulder,-58.5],[s*3.8,-54.5],[0,-50.3]],'#364053');
    line(ctx,[[s*5,-62.1],[s*shoulder,-58.5],[s*6,-56.5]],'#596475',.65);
  }
  if (m.bow) bowTie(ctx,m.bow);
}

// Coordinates below are relative to the visor. A single outline cuts each
// hairstyle, with quadratic curves on the swept parts and layered curls.
function hairPiece(ctx, color, start, ...segments) {
  ctx.beginPath();
  ctx.moveTo(...start);
  for (const segment of segments) {
    if (segment.length === 2) ctx.lineTo(...segment);
    else ctx.quadraticCurveTo(...segment);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function curl(ctx, x, y, r, color) {
  oval(ctx,x,y,r,r,color);
  ctx.beginPath();
  ctx.arc(x,y,r*.75,Math.PI,Math.PI*1.65);
  ctx.lineWidth = .65;
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(color,.16);
  ctx.stroke();
}

function rearHair(ctx, id, hair) {
  if(id==='Ginsburg'){
    oval(ctx,0,-9,5.2,4.6,hair);
    line(ctx,[[-3,-10],[0,-12],[2,-11]],'#d9d1bc',.9);
    rounded(ctx,-8,-9,16,14,6,hair);
  } else if (id === 'Barrett') {
    hairPiece(ctx,hair,[-7,-3],[-7,-10,1,-10],[8,-10,8,-2],[8,9,11,15],
      [6,18,-9,16],[-12,16],[-8,9,-7,-3]);
    for (const s of sides) line(ctx,[[s*6,-1],[s*6,7],[s*8.4,14]],shade(hair,.17),1.7);
  } else if (id === 'Kagan') {
    rounded(ctx,-8,-9,16,16,6,hair);
  } else if (id === 'Jackson' || id === 'Sotomayor') {
    rounded(ctx,-8.4,-9,16.8,17,5,hair);
    for (const s of sides) {
      for (let j=0;j<4;j++) curl(ctx, s*(6.9 + (j%2)*.6), -5+j*3.5, 2.9, hair);
      if (id === 'Jackson') {
        for (const x of [5.7,8.7]) {
          const strand = shade(hair,x>6 ? .04 : 0);
          for (let j=0;j<5;j++) curl(ctx,s*(x+Math.sin(j*1.5)),5+j*2.1,2.1,strand);
        }
      } else {
        curl(ctx,s*5.8,6.7,2.6,hair);
      }
    }
  }
}

function fringe(ctx, id, hair) {
  const light = shade(hair,.16), shadow = shade(hair,-.12);
  switch (id) {
    case 'Ginsburg':
      hairPiece(ctx,hair,[-7,0],[-10,-11,0,-10],[9,-10,7,0],[4,-6,0,-7],[-5,-6,-7,0]);
      for(const s of sides)line(ctx,[[0,-8],[s*3.8,-7],[s*6.4,-4]],'#d3cabe',1.1);
      break;
    case 'Scalia':
      hairPiece(ctx,hair,[-7,0],[-9,-8,-6,-8],[0,-12,6,-8],[8,-6,7,0],
        [5,-2,5,-5],[2,-4,0,-6],[-4,-5,-5,-5.6],[-7,0]);
      for(const s of sides)line(ctx,[[s*6.9,-.8],[s*6.5,-3.8],[s*5.9,-5]],'#e2d4c5',1.2);
      line(ctx,[[-4,-7],[0,-8.5],[4,-7.6]],light,1);
      break;
    case 'Kennedy':
      hairPiece(ctx,hair,[-7.2,-.5],[-8,-9,-.7,-8.6],[6.9,-8.9,7.2,-2],[7,.2],
        [6.1,-1.5,5.7,-4.3],[4.8,-7.9,-.5,-7.7],[-5.6,-7.7,-5.9,-3.8],[-7.2,-.5]);
      line(ctx,[[-5.8,-5.1],[-4.6,-6.9],[-1.6,-8]],light,.72);
      line(ctx,[[1.2,-8.1],[4.4,-7.2],[6.3,-5.1]],light,.65);
      break;
    case 'Breyer':
      for (const s of sides) {
        hairPiece(ctx,hair,[s*7.1,-.6],[s*8.3,-5.3,s*5.3,-6.2],
          [s*6,-4.6,s*5.95,-2.8],[s*7.1,-.6]);
        line(ctx,[[s*6.9,-2.4],[s*6.7,-4.2],[s*6.2,-5]],light,.64);
      }
      break;
    case 'Stevens':
      hairPiece(ctx,shadow,[-7.2,.3],[-8,-8,-5,-8],[4,-9],[8.4,-8,7.1,.3],
        [5.6,-1.5,5.3,-5.7],[0,-7],[-5.1,-5.7],[-7.2,.3]);
      hairPiece(ctx,hair,[-7,-2.4],[-8.7,-9,-3.9,-9.3],[1,-10.8,4.3,-8.9],
        [7.2,-9,7.2,-3.3],[5.8,-5.6,4,-6.6],[1.1,-6.2,-2.8,-5.4],
        [-4.3,-5.4,-5.1,-6.2],[-6.3,-5.3,-7,-2.4]);
      line(ctx,[[-5.2,-7.6],[-2.2,-8.6],[1.7,-8.7]],light,1.15);
      line(ctx,[[-3.8,-6.2],[-.7,-6.9],[3.6,-8.4]],shadow,.83);
      line(ctx,[[4.5,-8.3],[5.8,-7],[6.6,-5.7]],light,.8);
      break;
    case 'Barrett':
      hairPiece(ctx,hair,[-7.8,2],[-9,-10,-2,-10],[-.8,-10,1,-9.5],[9,-11,8,1],
        [6,-4,1,-7],[0,-5,-4,-4],[-6,-3,-7.8,2]);
      line(ctx,[[0,-8.5],[-3.7,-6.8],[-6.3,-4.7]],light,1.4);
      line(ctx,[[3,-8],[6,-6]],light,1);
      break;
    case 'Gorsuch':
      hairPiece(ctx,shadow,[-7,.2],[-8,-7,-6,-8],[5,-9],[8,-8,6.8,.3],[5,-5,3,-6],[-5,-5],[-7,.2]);
      hairPiece(ctx,hair,[-7,-2],[-9,-7,-5,-9],[-8,-9],[-1.5,-13,4.9,-10],[8,-11,7,-4],
        [6,-6.5,4.6,-6.6],[-3,-5,-5,-5],[-7,-2]);
      line(ctx,[[-6,-6],[-2,-8.6],[2,-9.4]],'#fffdf4',1.5);
      line(ctx,[[-3.5,-5.5],[2.5,-7.6]],shadow,.9);
      break;
    case 'Sotomayor':
      for (const [x,y,r] of [[-6,-6,3.5],[-4,-8.5,3.3],[-.5,-9.3,3.2],[3.1,-8,3.6],[6.7,-6.2,3.2],[-4.4,-5.8,2.6],[-1.6,-6.2,2.1],[1.7,-6.9,2.6],[4.6,-5.3,2.1]]) curl(ctx,x,y,r,hair);
      break;
    case 'Thomas':
      for (const s of sides) {
        line(ctx,[[s*6.7,-1.7],[s*6.5,-4],[s*5.4,-5.4]],hair,1.4);
        line(ctx,[[s*6.7,-2.5],[s*6.4,-4]],light,.65);
      }
      break;
    case 'Roberts':
      hairPiece(ctx,hair,[-7,-.5],[-8,-7,-5,-8],[-1,-10,4,-8.5],[8,-8,7,0],
        [5.6,-2,5.2,-5.2],[3,-6.4],[1,-5.4,-4.4,-5.7],[-6,-4,-7,-.5]);
      line(ctx,[[-5,-6.7],[-1,-7.8],[2.5,-7.6]],light,1.3);
      line(ctx,[[4.1,-7.3],[6,-5.6],[6.7,-3.6]],shadow,.9);
      break;
    case 'Alito':
      hairPiece(ctx,hair,[-7,-.5],[-8,-9,-2,-8.5],[7,-10,7,-4],[7,-1],
        [5.2,-1.2,5,-5],[4,-7.9,-2,-6.9],[-5.4,-6.4,-5.5,-3],[-7,-.5]);
      for (const s of sides) line(ctx,[[s*6.4,-1.8],[s*6,-4],[s*5.3,-5.3]],'#b2b6b9',1);
      break;
    case 'Kagan':
      hairPiece(ctx,hair,[-7.3,.8],[-10,-8,-3,-9.5],[2,-11,4.5,-9.2],[9,-9,7.1,.2],
        [5.4,-1.2,4.5,-6.3],[1,-3.3,-3.3,-3.4],[-7,-3,-7.3,.8]);
      line(ctx,[[-6,-5.1],[-2,-7.3],[2.6,-8.1]],light,1.25);
      line(ctx,[[-4.5,-3.8],[0,-5.1],[3.5,-7]],shadow,.7);
      break;
    case 'Kavanaugh':
      hairPiece(ctx,hair,[-6.8,0],[-10,-8,-5,-9],[-7,-10],[-1,-12,4,-9.8],[9,-10,7.7,-2],
        [6.5,0],[5.5,-4,3.7,-6.4],[1.2,-4.4,-4.8,-5.2],[-6.4,-4,-6.8,0]);
      line(ctx,[[-6.5,-6.8],[-3,-8.5],[1.8,-8.8],[4.5,-8.1]],light,1.4);
      line(ctx,[[-4.3,-5.8],[1,-7]],'#956c53',.7);
      line(ctx,[[5.2,-7],[6.6,-4]],light,.85);
      break;
    case 'Jackson':
      for (let j=0;j<5;j++) {
        const x = 3-j*1.65;
        line(ctx,[[x,-9.4],[x-2,-8.3],[x-4,-6.5],[x-5,-4.7]],hair,2.9);
        line(ctx,[[x,-10],[x-2,-9],[x-4,-7.5],[x-5,-5.6]],light,.65);
      }
      for (const [x,y] of [[4,-8.7],[5.6,-7.4],[6.7,-5.5],[7.3,-3.9]]) curl(ctx,x,y,2.1,hair);
      break;
  }
}

function head(ctx, id, m, voice) {
  const { shell, hair, glasses } = m;
  const rim = shade(shell,-.19);
  ctx.save();
  ctx.translate(0,-72.3);
  ctx.scale(m.width,1);
  for (const s of sides) {
    rounded(ctx,7.15*s-1.4,-2,2.8,5,1.3,'#414f5d');
    rounded(ctx,7.5*s-1,-1.5,2,3.8,.8,'#c5aa6b');
    oval(ctx,7.65*s,.2,.65,1.15,'#9cfff0');
    if (m.drop || m.pearls) {
      line(ctx,[[7.3*s,2.8],[7.3*s,4.8]],'#dab169',.8);
      oval(ctx,7.3*s,4.9,1,m.drop?1.5:1,pearl);
    }
  }
  rounded(ctx,-6.95,-7.8,13.9,15.9,[4.8,4.8,4,4],rim);
  rounded(ctx,-6.7,-7.8,13.4,14.8,[4.7,4.7,4,4],shell);
  polygon(ctx,[[-5.85,3.3],[-3.5,5],[-3.3,7],[-5.2,6]],shade(shell,-.08));
  polygon(ctx,[[5.85,3.3],[3.5,5],[3.3,7],[5.2,6]],shade(shell,-.12));
  line(ctx,[[-5.6,-4.3],[-4.6,-6],[-2.3,-6.7]],shade(shell,.14),.8);
  // Recessed visor, two mint LEDs and a separate speaker slot.
  rounded(ctx,-5.97,-2.5,11.94,5.7,2.2,shade(shell,.12));
  rounded(ctx,-5.97,-2.95,11.94,5.65,2.1,'#142d3c');
  rounded(ctx,-5.1,-2.25,10.2,1.2,.6,'#315265');
  for (const s of sides) {
    const eye = 2.75*s;
    const narrow = id === 'Alito' || id === 'Gorsuch';
    rounded(ctx,eye-1.18,narrow?-.85:-1.38,2.36,narrow?1.7:2.75,1,'#8cf3e0');
    oval(ctx,eye-.29,narrow?-.25:-.68,.55,.47,'#f5fff7');
    if (glasses) {
      ctx.strokeStyle = glasses;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(eye-3.05,-2.85,6.1,5.8,id==='Jackson'?[.85,.85,2.7,2.7]:1.35);
      ctx.stroke();
      line(ctx,[[s*1.4,-2.6],[s*6.4,-3.1]],id==='Jackson'?'#d68f48':'#595c63',.75);
    }
    if (m.wire) {
      line(ctx,[[s*5.7,-1.1],[s*7.1,-1.6]],m.wire,.62);
      ctx.beginPath();
      ctx.ellipse(s*3.1,.05,2.75,2.5,0,0,Math.PI*2);
      ctx.strokeStyle = m.wire;
      ctx.lineWidth = .58;
      ctx.stroke();
      line(ctx,[[s*1.9,-2.2],[s*3.1,-2.45],[s*4.6,-2.05]],'#ffe29d',.38);
    }
  }
  if (m.wire) line(ctx,[[-.6,-.9],[0,-1.15],[.6,-.9]],m.wire,.62);
  if (id === 'Thomas') line(ctx,[[-2.65,4],[0,3.6],[2.65,4]],'#63504a',.85);
  const smileY = id === 'Thomas' ? 4.85 : 4.25;
  if (voice) {
    // A pulsing speaker grille lights up for the duration of each line.
    rounded(ctx,-2.6,smileY-.65,5.2,2.15,1,'#142d3c');
    for (const bar of [-1,0,1]) {
      const h = .55 + (bar ? 1 - voice : voice);
      rounded(ctx,bar*1.4-.45,smileY+.4-h/2,.9,h,.35,'#8cf3e0');
    }
  } else {
    const corner = id === 'Breyer' ? 2.9 : 2.15;
    line(ctx,[[-corner,smileY],[-1,smileY+m.smile],[1,smileY+m.smile],[corner,smileY]],
      id==='Sotomayor'?'#953d37':'#33414a',.94);
  }
  if(hair)fringe(ctx, id, hair);
  ctx.restore();
}

// The portrait, floor actor and seated justice all share the avatar layers.
// Keep the shoes planted while the robe and head rise with the stride.
export function drawRobotJustice(ctx, x, y, id, { seated = false, facing = 1, stride = 0, voice = 0 } = {}) {
  const model = models[id];
  if (seated) drawJudgeChair(ctx,x,y);
  ctx.save();
  ctx.translate(x, y);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.lineJoin = 'round';
  if (!seated) legs(ctx, stride);
  ctx.translate(0, seated ? -5 : -Math.abs(stride) * .65);
  ctx.save();
  ctx.translate(0,-72.3);
  ctx.scale(model.width,1);
  rearHair(ctx,id,model.hair);
  ctx.restore();
  robe(ctx, model, seated, stride);
  head(ctx, id, model, voice);
  ctx.restore();
}

// The same joints, boots, sleeves and visor as a finished judicial robot.
// On the line the shell has no personal styling or assigned identity.
export function drawAssemblyJudge(ctx,stage,gap){
  const model={width:1.06,tie:'#a13d35',shell:'#cedadd',smile:.55};
  legs(ctx,0,stage===0?gap*20:0);
  if(stage===0){
    rounded(ctx,-8,-39,16,19,3,'#435465');
    for(const x of [-5,0,5])line(ctx,[[x,-37],[x,-24]],'#b3c3c7',1.3);
    line(ctx,[[0,-35],[0,-62]],'#728797',4);
    for(const y of [-47,-52,-57])line(ctx,[[-8,y],[8,y]],'#acc3cf',2);
    oval(ctx,0,-42,2.4,2.4,'#80f7d0');
    return;
  }
  robe(ctx,model,false,0,stage===1?17*gap:0);
  if(stage===2){
    ctx.save();ctx.translate(0,-gap*19);head(ctx,'assembly',model,0);ctx.restore();
  }
}
