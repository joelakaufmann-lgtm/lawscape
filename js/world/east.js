import { DISTRICT_VISITORS } from '../data/mars-court.js';

// Public thresholds, interiors and approach tiles share one source of truth.
export const EAST_LOTS=[
  [84,'law_school','Law School',7],
  [91,'jail','Jail',5],
  [97,'defenders_lobby','Public Defenders Office of Mars',5],
  [103,'attorneys_lobby','District Attorneys Office of Mars',5],
  [110,'newsroom','Mars Broadcasting Center',7],
  [116,'registry','State Bar of Mars',5],
];
export const FLOORS_WIDGET=['widget','widget_sales','widget_legal','widget_exec','widget_board'];
export const widgetLift=(floor)=>({type:'dome_lift',x:2,y:0,floor,interact:{label:'Widget elevator · Floor '+floor,action:'widget_lift',standAt:{x:3,y:2}}});
function room(id,name,w,h,material='w') {
  return {id,name,w,h,walls:'wood',spawn:{x:Math.floor(w/2),y:h-2},tile(x,y){return x===0||y===0?'x':material;},props:[],npcs:[],portals:[]};
}
function fixture(type,x,y,action,label,sx=x,sy=y+1) {
  return {type,x,y,interact:{label,action,standAt:{x:sx,y:sy}}};
}
function station(x,y,plate,style='office'){return {type:'worktop',x,y,plate,style};}
export function correspondent(id,x,y) {
  return {id,name:id==='iris'?'I.R.I.S. · MBC':'P.I.X. · MBC',x,y,talk:'press',icon:'dot',look:{media:true}};
}
export const EAST_ZONES={};
export const EAST_DOORS=[];
export const EAST_GARDEN=[];
for(const [x,id,name,width] of EAST_LOTS){
  const small=id.endsWith('_lobby')||id==='registry';
  const z=room(id,id==='newsroom'?'MBC':name,small?11:17,small?9:13,small?'m':id==='jail'?'f':'w');
  EAST_ZONES[id]=z;
  EAST_DOORS.push({x,y:5,to:id,label:name,dest:{...z.spawn}});
  z.portals.push({x:z.spawn.x,y:z.h-1,label:'Return to the Judicial Dome',to:'street',dest:{x,y:6}});
  EAST_GARDEN.push({type:'bldg_'+id,x:x-Math.floor(width/2),y:4},{type:'lamppost',x:x+2,y:5});
}
for(const x of [80,88])EAST_GARDEN.push({type:'succulent',x,y:4});
for(const x of [78,87,94,101,112,117]){
  EAST_GARDEN.push({type:x%3===0?'saguaro':'cactus',x,y:11,variant:x%3},{type:'basalt',x:x+2,y:11},{type:'succulent',x:x+2,y:13},
    {type:'cactus',variant:x%2,x:x-1,y:16},{type:'basalt',x:x+1,y:x===117?19:17},{type:'gardenlight',x:x===117?116:x,y:15});
}
for(const [x,y] of [[6,12],[15,13],[9,19],[28,18],[37,12],[45,11],[56,19],[41,12],[53,18],[60,17],[69,17],[82,16],[92,12],[106,16],[114,16]])
  EAST_GARDEN.push({type:'basalt',x,y});

for(const [x,variant,size] of [[114,5,73],[115,1,44],[117,4,64]])
  EAST_GARDEN.push({type:'tropical',x,y:5,variant,size});
EAST_GARDEN.filter(p=>p.type==='basalt').forEach((stone,i)=>{stone.variant=i%6;});
const school=EAST_ZONES.law_school;
school.props.push(fixture('projection',2,1,'class','The missing mugs · Professor Jev',8,3),
  {type:'lectern',x:8,y:4});
for(const y of [6,8,10])for(const x of [2,6,10,13])school.props.push({...fixture('tier',x,y,'class_seat','Take a seat with Professor Jev'),level:(y-6)/2});
school.npcs.push({id:'claus',name:'Professor Jev',x:7,y:3,talk:'class',icon:'dot',look:{professor:true}});

const jail=EAST_ZONES.jail;
const cell={type:'cell',x:12,y:1};
export const CUSTODY_POS={x:cell.x+1,y:cell.y+1};
jail.props.push(cell);
jail.npcs.push({id:'marshal',name:'Officer C.O.P.P.E.R.',x:11,y:9,talk:'about',icon:'dot',look:{officer:true},
  line:'The visiting table is open. The cell is for attorneys whose online run ended in disbarment. I keep their files private.'});
jail.props.push(fixture('visiting',7,6,'interview','Visiting table · Private interview',8,7),
  {type:'visitorchair',x:8,y:7,facing:'n'},{type:'visitorchair',x:8,y:5,facing:'s'},
  fixture('visiting',3,6,'prisoner_interview','Lithy-Um · Client interview',4,7),
  {type:'visitorchair',x:4,y:7,facing:'n'},{type:'visitorchair',x:4,y:5,facing:'s'},
  {type:'wallclock',x:8,y:0});
jail.npcs.push({id:'courier17',name:'Lithy-Um',x:4,y:4,speed:6,wander:true,route:[[2,4],[6,4],[4,4]],icon:'dot',talk:'prisoner_interview',
  look:{lithium:true}});

for(const [id,office,title] of [['defenders_lobby','defender','Defense'],['attorneys_lobby','prosecutor','Prosecution']]){
  const lobby=EAST_ZONES[id],defense=office==='defender';
  lobby.tile=(x,y)=>!x||!y?'x':x>=4&&x<=6&&y>=2&&y<=7?'r':'w';
  lobby.props.push({type:'entry',x:7,y:0,plate:defense?'Public Defender':'District Attorney'},
    {type:'plant',x:1,y:1});
  if(defense){
    lobby.props.push({type:'chesterfield_side',x:1,y:3},{type:'mahogany',x:3,y:4},{type:'floorlamp',x:1,y:6});
  }else{
    lobby.props.push({...fixture('desk',2,4,'mateo_line','Call Mateo · Public case law',3,5),screen:'n'},{type:'officechair',x:3,y:3});
    lobby.npcs.push({id:'da_secretary',name:'Rosa Vega · Secretary',x:3,y:3,seated:true,icon:'dot',talk:'about',
      look:{suit:'#374644',gender:'female',skin:3,hair:1,hairStyle:3,eye:2},
      line:'Welcome to the District Attorney’s Office. For case law, I can put you through to Mateo right here. The door on the right leads to the prosecutor and the Lithy-Um file.'});
  }
  lobby.portals.push({x:8,y:1,to:office,station:defense?'Defense office':'DA’s office',
    label:defense?'Right door · Defense office':'Right door · DA’s office',dest:{x:5,y:7}});
  const z=room(office,defense?'John Adams · Public Defender':'Preet Bharara · District Attorney',11,9);
  if(!defense)z.props.push(fixture('clipping',4,0,'tribute','Preet Bharara · Mars v. Moneybags',5,2));
  z.props.push({...fixture('executivedesk',4,4,'case_file',title+' · The missing mineral sample',5,5),
      defense,style:'files'},
    {type:'bookshelf',x:2,y:1,label:'FILES',full:true},
    {type:'floorlamp',x:8,y:1});
  if(defense)z.props.push({type:'plant',x:8,y:5});
  z.tile=(x,y)=>!x||!y?'x':x>=3&&x<=7&&y>=3&&y<=6?'r':'w';
  z.npcs.push({id:defense?'john_adams':'preet_bharara',name:defense?'John Adams':'Preet Bharara',
    x:5,y:3,talk:'tribute',icon:'dot',facing:-1,look:defense
      ? {portrait:'adams',wig:true,faceShape:2,suit:'#25334c',shirt:'#faf1da',tie:'#f8e5bc',silhouette:'relaxed'}
      : {portrait:'bharara',skin:3,hair:0,hairStyle:6,faceShape:1,suit:'#213758',shirt:'#f6fbff',tie:'#9a3241',silhouette:'relaxed'}},
    {id:office+'_clerk',name:defense?'Nora · Robot law clerk':'Mateo · Robot law clerk',x:2,y:5,talk:defense?'defense_clerk':'da_clerk',icon:'dot',wander:true,speed:1.55,
      look:{robotLawClerk:defense?'nora':'mateo'},
      line:defense?'The interview notes are on the desk. I’m checking the courier’s timeline.':'I really shouldn’t tell you about this case.'});
  z.portals.push({x:5,y:8,to:id,dest:{x:8,y:2},label:'Back to reception'});
  EAST_ZONES[office]=z;
}
const studio=EAST_ZONES.newsroom;
studio.props.push(fixture('newsdesk',9,4,'press','TV studio · Go on air',10,5),
  fixture('newswire',0,1,'earth_news','MBC · LegalQuants Newsroom and Insights',2,6),station(5,8,''),{type:'studio_cam',x:12,y:7,rail:true},{type:'studio_cam',x:9,y:8});
studio.npcs.push(correspondent('iris',6,5),correspondent('pix',10,3));
const registry=EAST_ZONES.registry;
registry.tile=(x,y)=>!x||!y?'x':x>=4&&x<=6&&y>=3&&y<=7?'r':'m';
registry.props.push(fixture('barcounter',4,4,'registry','State Bar of Mars · Verification and review',5,5),
  fixture('visitor_ledger',9,6,'visitor_ledger','Visitor ledger',8,7));
registry.npcs.push({id:'clerk',name:'A.D.A. · State Bar of Mars',x:5,y:3,talk:'registry',icon:'dot',look:{robotButler:true}});

for(const [i,id] of FLOORS_WIDGET.entries()){
  if(i===0)continue;
  const z=room(id,'Widget, Inc. · '+['','Sales & MSE','In-house legal','Executive offices','Boardroom'][i],17,13,i===1?'f':'m');
  z.props.push(widgetLift(i+1),{type:'plant',x:15,y:2},{type:'plant',x:1,y:10});
  z.portals.push({x:8,y:12,label:'Express lift · Lobby',to:'widget',dest:{x:3,y:3}});
  EAST_ZONES[id]=z;
}
const sales=EAST_ZONES.widget_sales;
sales.props.push(fixture('market',6,0,'market','MSE · Simulated quotes',8,2));
for(const x of [2,5,10,13])for(const y of [6,9])sales.props.push(station(x,y,'','sales'));
EAST_ZONES.widget_legal.props.push(...['Transit','Claims'].map((name,i)=>({...fixture('worktop',4+7*i,3,'clause',name),style:'files'})),
  fixture('boardtable',6,6,'clause','§ Delivery · Read the marked shipping clause',8,8));
for(const x of [4,11])for(const y of [3,8])EAST_ZONES.widget_exec.props.push(station(x,y,''));
EAST_ZONES.widget_board.props.push({type:'boardtable',x:6,y:6,ring:true},
  ...[6,8,10].flatMap(x=>[5,8].map(y=>({type:'clientchair',x,y,facing:y===8?'n':'s'}))));

for(const [i,line] of [
  'A full set of vacuum-safe mugs for the price of a single launch. Shall I put you down for 120?',
  'Do we promise to ship on Earth or deliver on Mars? In-house legal has the markup upstairs.',
  'My order has been in transit for three sols. The tracker just sent me a postcard from Phobos.'
].entries()) sales.npcs.push({id:'sales'+i,name:['P.I.T.C.H.','P.A.C.K.','R.M.A.'][i]+' · Sales',x:[3,6,11][i],y:5,talk:'about',look:{robotTech:true},icon:'dot',line});
for(const [i,name] of ['Mr. Moneybags · CEO','Goldie Sachs · CTO'].entries())
  EAST_ZONES.widget_exec.npcs.push({id:i?'larry':'moneybags',name,x:5,y:2+5*i,icon:'dot',talk:'about',
    look:i?{suit:'#164957',shirt:'#fdf1d4',tie:'#d49a45',gender:'female',hairStyle:11,skin:5,hair:0,eye:0,
      faceShape:2,silhouette:'slim',outfit:'skirt',earrings:'#ffd264',watch:'#e2b358'}:
      {suit:'#613051',tie:'#f4b447',shirt:'#fff7e1',hairStyle:5,skin:1,hair:2},
    line:i?'One scanner went offline at 16:40. I can recover its timestamps. I can’t tell you what was in the crate.':
      'The DA wants our shipping records. Tell Goldie to preserve the original log, including that gap at 16:40.'});

const chambers=room('judges_chambers','Judge’s Chambers',15,11,'f');
chambers.npcs.push(...DISTRICT_VISITORS);
chambers.props.push(fixture('justice_shelves',0,5,'justice_library','Supreme Court library',2,8),
  fixture('terminal',6,6,'create_judge','Judge design terminal',7,7),
  fixture('terminal',2,6,'production_schedule','Production Schedule',3,7));
for(const [i,x] of [2,6,10].entries()){
  chambers.props.push({type:'assembly',x,y:2,stage:i});
  chambers.npcs.push({id:'builder'+i,name:['Rivet · Chassis fitter','Torque · Arm technician','Head technician'][i],x,y:3,
    look:{robotTech:true},icon:'dot',talk:'about',line:[
      'I’m fitting the legs. The balance test comes before the walk to the bench.',
      'A steady hand starts at the shoulder. Watch the arm lock into place.',
      'The head goes on last. Then we test both optical sensors. Use the central terminal to propose a judge.'
    ][i]});
}
chambers.portals.push({x:7,y:10,to:'district_court',label:'Return to District Court',dest:{x:3,y:1}});
EAST_ZONES.judges_chambers=chambers;
