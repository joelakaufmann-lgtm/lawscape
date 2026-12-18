// Keep the common actor's walking legs, seat pose and clothing. These robots
// have articulated arms, tools and faceplates sized for the same collars.
import { line, rounded, oval, polygon } from './robots.js';
import { shade } from '../engine/palette.js';

const accentCollar='#f6efe0';
const ink='#12212e', gold='#efb75c', steel='#b7d3dd';
const trim={
  tim:{shell:'#b8cbe0',accent:'#eab15c',eyes:'#9cfaff'},
  bobby:{shell:'#cc804a',accent:'#df553d',eyes:'#ffdb73'},
  mara:{shell:'#47998f',accent:'#ffa535',eyes:'#8affde'},
  juniper:{shell:'#a9cdb4',accent:'#8b78d8',eyes:'#fff0b0'},
};

function cowl(ctx,look,t,talking){
  const {shell,accent,eyes}=trim[look.robotCrew];
  const tim=look.robotCrew==='tim', bobby=look.robotCrew==='bobby';
  const w=bobby?12:tim?10:10.5;
  const metal=ctx.createLinearGradient(-w,-74,w,-69);
  for(const [offset,color] of [[0,shade(shell,-.45)],[.3,shell],[.55,shade(shell,.26)],[1,shade(shell,-.25)]])
    metal.addColorStop(offset,color);
  rounded(ctx,-3,-66,6,6,1,ink);
  line(ctx,[[-2.5,-61.8],[2.5,-61.8]],gold,1);
  for(const s of [-1,1]){
    rounded(ctx,w*s-2.5,-75.5,5,10,2,ink);
    rounded(ctx,w*s-1.9,-74,3.8,7,1.8,accent);
    oval(ctx,w*s,-70.5,1.25,2.2,ink);
  }
  rounded(ctx,-w,-82,2*w,19.5,tim?4:6,ink);
  rounded(ctx,-w+.7,-81.4,2*w-1.4,18,tim?4:6,metal);
  rounded(ctx,-w+2,-77,2*w-3,10,4,ink);
  const blink=Math.sin(t*2.3)>.992;
  for(const s of [-1,1]){
    const x=.8+s*4.5;
    if(tim){
      rounded(ctx,x-4.3,-76.6,8.6,9.3,2.8,gold);
      rounded(ctx,x-3.3,-75.6,6.6,7.3,2,ink);
    }
    oval(ctx,x+.4,-72,bobby?1.8:1.45,blink ? .5 : 2.5,eyes);
    if(!blink)oval(ctx,x,-73,.8,.7,'#ffffff');
  }
  if(bobby){
    // The driver's split grille follows his old handlebar moustache.
    polygon(ctx,[[-7,-64],[-5,-68],[1,-67],[7,-68],[9,-64],[4,-65],[1,-64],[-3,-65]],'#522d22');
    line(ctx,[[-12,-71],[-10,-64],[-4,-64]],ink,1.2);
    rounded(ctx,-6,-65.5,4,2.5,1,ink);
  }else if(look.robotCrew==='juniper'){
    // A broader smile for the judge who looks after young witnesses.
    line(ctx,[[-3.4,-66.6],[-1.5,-65],[2.6,-65],[4.6,-66.6]],ink,1.2);
  }else{
    line(ctx,[[-2.4,-66],[-1,-65],[2,-65],[3.7,-66]],ink,1);
  }
  if(talking)rounded(ctx,-2,-66,6,1.6+Math.sin(t*17),1,eyes);
  if(look.hardHat){
    // Ribbed hard hat and shielded headlamp.
    rounded(ctx,-11,-88,22,12,6,'#c76514');
    rounded(ctx,-10,-88,20,10,5,'#ffcb48');
    rounded(ctx,-2,-89,4,10,1,gold);
    rounded(ctx,-13,-80,27,3,1.5,'#f28f18');
    rounded(ctx,-3,-85,8,6,2,ink);
    oval(ctx,1,-82,2.6,2.4,'#fff5a4');oval(ctx,1,-82,1.3,1.5,'white');
    line(ctx,[[-12,-78],[13,-78]],'#ffe693',.9);
  }else if(look.hat==='cap'){
    rounded(ctx,-11,-87,22,10,5,'#94312b');
    rounded(ctx,-5,-87,15,10,5,accent);
    rounded(ctx,-8,-80,25,3,1.5,'#b8392a');
    polygon(ctx,[[0,-85],[5,-85],[8,-83],[5,-81],[0,-81],[3,-83]],'#fff2d1');
  }else if(look.robotCrew==='juniper'){
    // A juniper sprig with three berries.
    line(ctx,[[0,-81],[1,-92]],'#3f6b4c',1.6);
    for(let i=0;i<4;i++)for(const s of [-1,1])line(ctx,[[.2+i*.2,-83-i*2.2],[s*(6-i)+.4,-86-i*2.2]],i%2?'#5d9a6b':'#78b884',1.5);
    for(const [x,y] of [[-3,-83],[3.5,-84],[0,-88]]){oval(ctx,x,y,1.8,1.8,'#4a4590');oval(ctx,x-.5,y-.5,.6,.6,'#b9b1f2');}
  }else{
    // Docket light and a brushed tungsten crest above the readers.
    line(ctx,[[-8,-80],[-11,-86]],ink,1.8);
    oval(ctx,-11,-86,2.4,2.4,gold);oval(ctx,-11,-86,1.5,1.5,eyes);
    for(let i=-1;i<=1;i++)rounded(ctx,-1+i*3,-81,2,3,1,'#526981');
  }
}

function arm(ctx,coat,side,x,y){
  line(ctx,[[side*9,-56],[side*14,-45],[x,y]],ink,6);
  line(ctx,[[side*9,-56],[side*14,-45]],coat,5);
  line(ctx,[[side*14,-45],[x,y]],steel,3.6);
  oval(ctx,side*14,-45,3.4,3.4,ink);
  oval(ctx,side*14,-45,2.2,2.2,steel);
  oval(ctx,side*14,-45,1,1,ink);
}
function grip(ctx,x,y){
  rounded(ctx,x-3,y-3,6,6,2,ink);
  for(let i=0;i<3;i++)rounded(ctx,x-2.4,y-2.5+i*1.8,4.8,1.5,.6,steel);
}

export function drawCrew(ctx,look,seated,t,talking){
  const coat=look.suit;
  if(look.robotCrew==='tim'){
    // Wax-red docket stamp and tabbed filing jacket.
    arm(ctx,coat,-1,-18,-51);arm(ctx,coat,1,11,-43);
    rounded(ctx,-20,-55,6,9,2,'#95372f');
    rounded(ctx,-23,-48,12,4,1,gold);rounded(ctx,-23,-45,12,2,1,ink);
    oval(ctx,-17,-55,4,3,'#da5246');grip(ctx,-19,-51);
    rounded(ctx,6,-54,14,21,1,'#9e4b33');rounded(ctx,7,-53,12,18,1,'#fff2cc');
    rounded(ctx,6,-50,14,17,1,'#dba14c');rounded(ctx,6,-52,7,4,1,'#dba14c');
    rounded(ctx,10,-47,7,4,.5,'#ffefd4');grip(ctx,9,-40);
  }else if(look.robotCrew==='bobby'){
    if(seated){
      // He leaves his parcel at the depot when called as a witness.
      for(const side of [-1,1]){arm(ctx,coat,side,side*6,-36);grip(ctx,side*6,-36);}
    }else{
      arm(ctx,coat,-1,-12,-33);arm(ctx,coat,1,14,-35);
      rounded(ctx,-15,-40,32,17,1,ink);
      rounded(ctx,-14,-39,30,15,1,'#ce8747');
      polygon(ctx,[[-14,-39],[-9,-43],[14,-43],[16,-39]],'#f7bc78');
      rounded(ctx,-2,-43,5,19,.4,'#ffe0a0');
      rounded(ctx,5,-35,8,6,1,'#fff4d5');
      for(const x of [6,8,9,11])rounded(ctx,x,-34,1,4,0,ink);
      grip(ctx,-13,-32);grip(ctx,15,-32);
    }
  }else if(look.robotCrew==='juniper'){
    // Open hands resting toward the witness.
    for(const side of [-1,1]){arm(ctx,coat,side,side*9,-38);grip(ctx,side*9,-37);}
    polygon(ctx,[[-5,-60],[0,-55],[5,-60],[3,-50],[0,-52],[-3,-50]],accentCollar);
  }else{
    // A survey screen and a yellow-handled spanner for the diggers.
    arm(ctx,coat,-1,-17,-39);arm(ctx,coat,1,10,-38);
    line(ctx,[[-15,-26],[-19,-50]],ink,4.5);
    line(ctx,[[-15,-26],[-19,-50]],gold,2.5);
    polygon(ctx,[[-20,-46],[-24,-50],[-23,-56],[-20,-51],[-17,-52],[-17,-57],[-14,-52],[-17,-47]],steel);
    grip(ctx,-17,-39);
    rounded(ctx,5,-51,15,21,2,ink);rounded(ctx,6,-50,13,17,1,'#18546a');
    for(let i=0;i<3;i++)line(ctx,[[7,-42+i*3],[11,-46+i*3],[14,-44+i*3],[18,-47+i*3]],i===0?gold:'#74fae3',1.1);
    grip(ctx,9,-36);
  }
  cowl(ctx,look,t,talking);
}
