import { drawRobotJustice } from '../entities/justices.js';
import { line, oval, rounded } from '../entities/robots.js';
import { DISTRICT_VISITORS } from '../data/mars-court.js';

const cast = ['scj-104', 'scj-107', 'scj-101', 'scj-103', 'scj-108']
  .map(id => DISTRICT_VISITORS.find(j => j.justiceId === id));

// A static, front-facing view during the debate. The assembly floor, players
// and their network positions are untouched. Repaint only on speaker change.
export function drawDebateBench(canvas, speaker) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1000, canvas.height / 300);
  function band(y, height, colors) {
    const gradient = ctx.createLinearGradient(0, y, 0, y + height);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, y, 1000, height);
  }
  band(0, 221, ['#170d0ba6','#110b1100','#110c1660','#0d111bea']);
  for (let i = 0; i <= 5; i++) {
    const x = i * 200;
    const brass = ctx.createLinearGradient(x-9,0,x+9,0);
    ['#281919','#a86a3c','#f0c990','#6c4733','#36251e','#1b1314'].forEach((c,j) => brass.addColorStop(j/5,c));
    ctx.fillStyle = brass;
    ctx.fillRect(x-9,0,18,216);
    line(ctx,[[x,16],[x,79]],'#ffcc82',2.5);
  }

  ctx.save();
  ctx.beginPath();ctx.rect(0,0,1000,219);ctx.clip();
  for (const [i, member] of cast.entries()) {
    const x = 100 + i * 200;
    ctx.save();
    ctx.translate(x, 388);
    ctx.scale(3.85, 3.85);
    drawRobotJustice(ctx, 0, 0, member.surname, { seated: true, facing: i > 2 ? -1 : 1 });
    ctx.restore();
    if (speaker && member.justiceId !== speaker) {
      ctx.fillStyle = '#100e2057';
      ctx.fillRect(x-91,0,182,220);
    }
  }
  ctx.restore();

  // Polished walnut, a brass lip, individual gooseneck mics and nameplates.
  band(219, 22, ['#603422','#b77b50','#73391c','#351717']);
  band(241, 59, ['#a46332','#4d2113','#2d1614','#140e11']);
  band(241, 6, ['#51341b','#ffd08b','#95542c']);
  for (const [i, member] of cast.entries()) {
    const x = 100 + i * 200, active = member.justiceId === speaker;
    const glow = active ? '#90ffe6' : '#b69262';
    const side = i > 2 ? 1 : -1;
    ctx.save();ctx.translate(x,0);
    ctx.scale(side,1);
    oval(ctx,68,231,21,4,'#23150ec2');
    rounded(ctx,55,220,25,10,4,'#10151a');
    const arm = [[67,223],[67,180],[45,156]];
    line(ctx,arm,'#0e1117',6);
    line(ctx,arm,'#928b7e',1.5);
    line(ctx,[[47,158],[39,150]],'#10141c',13);
    line(ctx,[[50,160],[45,165]],glow,3);
    ctx.restore();
    rounded(ctx,x-87,253,174,37,4,glow);
    rounded(ctx,x-85,255,170,33,3,active ? '#103e3d' : '#211918');
    ctx.fillStyle = active ? '#d7fff5' : '#efd0a4';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(member.surname, x, 281, 158);
    if (active) {
      const spot = ctx.createRadialGradient(x,241,0,x,241,85);
      spot.addColorStop(0,'#6affe08a');
      spot.addColorStop(1,'#6affe000');
      ctx.fillStyle = spot;
      ctx.fillRect(x-86,200,172,55);
      line(ctx,[[x-81,243],[x+81,243]],glow,4);
    }
  }
  ctx.restore();
}
