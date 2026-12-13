import { texture } from '../engine/habitat.js';

// Sprite crops and the two bottom corners of each street-facing wall,
// in 480-unit atlas coordinates. Height is measured in world pixels.
const fronts = {
  law_school: ['east',4,3,536,496,28,478,435,486,332],
  jail: ['east',548,56,1020,490,560,481,925,481,145],
  defenders_lobby: ['east',1040,65,1528,500,1058,482,1434,483,156],
  attorneys_lobby: ['east',9,580,515,1005,34,989,421,991,164],
  newsroom: ['east',529,504,1008,1003,544,986,929,986,356],
  registry: ['east',1033,503,1510,1009,1056,993,1424,993,177],
  tower:          ['civic',    4,  1,231,244,  10,198,201,241,357],
  tudor:          ['civic',  241,  4,479,243, 247,200,438,241,248],
  court_plaza:    ['civic',    0,248,237,479,   2,442,192,475,199],
  district_court: ['civic',  240,250,479,478, 245,432,443,472,208],
  tavern:         ['market',   3,  0,231,243,  10,201,185,241,212],
  steakhouse:     ['market', 247,  6,479,244, 254,202,412,240,170],
  library:        ['market',   3,244,235,479,   8,439,187,474,215],
  barber:         ['market', 246,245,477,479, 253,440,426,479,161],
  lqhq:           ['orbital',  4, 17,232,238,   7,192,189,230,272],
  datacenter:     ['orbital',242, 25,476,238, 246,196,421,234,222],
  tailor:         ['orbital',  1,270,230,459,   9,421,180,457,108],
  depot:          ['orbital',239,265,478,454, 243,413,431,449,126],
};

export function paintFacade(ctx, key, x, y, tiles) {
  const spec=fronts[key];
  if (!spec) return false;
  const [file,left,top,right,bottom,x1,y1,x2,y2,height]=spec;
  const sheet=texture(file);
  if (!sheet) return false;
  // Use the open lot west of the law office for its entrance wing.
  const extension = key==='tower' ? 1.4*32 : 0;
  const w=tiles*32+extension, sx=w/(x2-x1), sy=height/(y1-top);
  // Keep columns vertical as we line up the threshold with the sidewalk.
  const slope=(w/2-(y2-y1)*sy)/(x2-x1);
  ctx.save();
  ctx.translate(x-32-extension,y-extension/2);
  ctx.fillStyle='#21141d50';ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(w,w/2);ctx.lineTo(w+47,w/2-24);
  ctx.lineTo(w+67,w/2-16);ctx.lineTo(w+8,w/2+9);ctx.lineTo(-4,5);ctx.fill();
  ctx.transform(sx,slope,0,sy,0,0);
  const r=sheet.width/(file==='east'?1536:480), s=sheet.height/(file==='east'?1024:480);
  ctx.drawImage(sheet,left*r,top*s,(right-left)*r,(bottom-top)*s,
    left-x1,top-y1,right-left,bottom-top);
  ctx.restore();
  return true;
}

// Test the projected, sloping front wall rather than a rectangle around a
// doorway. A pointer on the sidewalk still selects the walking surface.
export function facadeAt(renderer,buildings,mx,my){
  for(const {key,prop,width,door} of buildings){
    const anchor=renderer.worldToScreen(prop.x,prop.y+(key==='widget'?2:0));
    const x=(mx-anchor.x)/(renderer.viewScale*renderer.aspect)+32;
    const y=(my-anchor.y)/renderer.viewScale+16;
    const height=fronts[key]?.[9] || 370;
    if(x>=(key==='tower'?-44:0)&&x<=width*32&&y<=x*.5+2&&y>=x*.5-height)return door;
  }
  return null;
}
