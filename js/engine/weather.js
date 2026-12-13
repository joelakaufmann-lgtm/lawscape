import { viewMinute, storm, dusk } from '../day.js';

// Paint only the window surface. Room furnishings and people stay indoors.
export function windowLight(ctx,width,height,sunward=true){
  const front=storm(),minute=viewMinute(),dark=dusk();
  ctx.save();
  const warm=ctx.createLinearGradient(0,0,0,height);
  warm.addColorStop(0,'#ffc161');warm.addColorStop(.85,'#ff9168');warm.addColorStop(1,'#bc6553');
  ctx.fillStyle=warm;ctx.globalAlpha=.20*(1-dark);ctx.fillRect(0,0,width,height);
  ctx.fillStyle=front?'#251826':'#0b1931';ctx.globalAlpha=dark*(.36+(front?.level||0)*.45);
  ctx.fillRect(0,0,width,height);
  if(sunward){
    const x=width*.63,y=height*.45;
    const g=ctx.createRadialGradient(x,y,0,x,y,.48*height);
    g.addColorStop(0,'#e4ffff');g.addColorStop(.18,'#93deffbd');g.addColorStop(1,'#6394ff00');
    ctx.globalAlpha=Math.max(0,1-Math.abs(minute-1095)/100)*(1-(front?.level||0));
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  }
  ctx.restore();
}

// Screen-space skylight stays behind the HUD at both street and orbital zoom.
export function atmosphere(ctx,w,h,t,reduced) {
  const minute=viewMinute(),front=storm(),night=minute>1180&&minute<1700;
  const sunset=Math.max(0,1-Math.abs(minute-1095)/100);
  ctx.save();
  if(!night){
    const sun=w*(.15+.7*Math.min(1,Math.max(0,(minute-360)/780))),y=h*(.035+.12*sunset);
    const grad=ctx.createLinearGradient(0,0,0,h*.53);
    grad.addColorStop(0,'#f3b470af');grad.addColorStop(.46,'#f5917040');grad.addColorStop(1,'#ec794000');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    if(sunset){
      const glow=ctx.createRadialGradient(sun,y,0,sun,y,Math.min(w,h)*.32);
      glow.addColorStop(0,'#f5ffff');glow.addColorStop(.09,'#ddfaff');glow.addColorStop(.26,'#86caf6bd');glow.addColorStop(1,'#6189fe00');
      ctx.fillStyle=glow;ctx.globalAlpha=sunset;ctx.fillRect(0,0,w,h);
    }
  }
  if(front){
    const a=front.level;
    ctx.globalAlpha=a*.7;ctx.fillStyle='#180f19';ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=a*.5;
    const wind=reduced?0:t;
    for(let i=0;i<9;i++){
      const x=((i*717+wind*(35+i*7))%(w*2))-w*.5,y=h*((i*37)%100)/100;
      const fog=ctx.createRadialGradient(x,y,0,x,y,w*.52);
      fog.addColorStop(0,'#a04c2685');fog.addColorStop(1,'#ae712500');
      ctx.fillStyle=fog;ctx.fillRect(0,0,w,h);
    }
    ctx.fillStyle='#e5ac75';
    for(let i=0;i<120;i++)ctx.fillRect((i*719+wind*(190+i))%w,(i*241+wind*17)%h,i%9+1,1);
  }
  ctx.restore();
}
