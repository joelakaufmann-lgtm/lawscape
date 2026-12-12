// Public thresholds, interiors and approach tiles share one source of truth.
export const EAST_LOTS=[
  [84,'law_school','Law School',7],
  [91,'jail','Jail',5],
  [97,'defenders_lobby','Public Defenders Office of Mars',5],
  [103,'attorneys_lobby','District Attorneys Office of Mars',5],
  [110,'newsroom','Newsroom',7],
  [116,'registry','Attorney Registry',5],
];
export const FLOORS_WIDGET=['widget','widget_sales','widget_legal','widget_exec','widget_board'];
export const widgetLift=(floor)=>({type:'dome_lift',x:2,y:1,floor,interact:{label:'Widget elevator · Floor '+floor,action:'widget_lift',standAt:{x:3,y:2}}});
function room(id,name,w,h,material='w') {
  return {id,name,w,h,walls:'wood',spawn:{x:Math.floor(w/2),y:h-2},tile(x,y){return x===0||y===0?'x':material;},props:[],npcs:[],portals:[]};
}
function fixture(type,x,y,action,label,sx=x,sy=y+1) {
  return {type,x,y,interact:{label,action,standAt:{x:sx,y:sy}}};
}
function station(x,y,plate,style='office'){return {type:'worktop',x,y,plate,style};}
export function correspondent(id,x,y) {
  return {id,name:id==='iris'?'I.R.I.S. · Dome News':'P.I.X. · Dome News',x,y,talk:'press',icon:'dot',look:{media:true}};
}
export const EAST_ZONES={};
export const EAST_DOORS=[];
export const EAST_GARDEN=[];
for(const [x,id,name,width] of EAST_LOTS){
  const small=id.endsWith('_lobby')||id==='registry';
  const z=room(id,name,small?11:17,small?9:13,small?'m':id==='jail'?'f':'w');
  EAST_ZONES[id]=z;
  EAST_DOORS.push({x,y:5,to:id,label:name,dest:{...z.spawn}});
  z.portals.push({x:z.spawn.x,y:z.h-1,label:'Return to the Judicial Dome',to:'street',dest:{x,y:6}});
  EAST_GARDEN.push({type:'bldg_'+id,x:x-Math.floor(width/2),y:4},{type:'lamppost',x:x+2,y:5});
}
for(const x of [80,88,94,100,106])EAST_GARDEN.push({type:'succulent',x,y:4});
for(const x of [78,87,94,101,112,117]){
  EAST_GARDEN.push({type:'saguaro',x,y:11},{type:'basalt',x:x+1,y:12},{type:'succulent',x:x+2,y:13},
    {type:'succulent',x:x-1,y:16},{type:'basalt',x:x+1,y:17},{type:'gardenlight',x,y:15});
}
for(const [x,y] of [[6,12],[15,13],[41,12],[53,18],[60,17],[69,17],[82,16],[92,12],[106,16],[114,16]])
  EAST_GARDEN.push({type:'basalt',x,y});

const school=EAST_ZONES.law_school;
school.props.push(fixture('projection',6,1,'class','The missing mugs · Professor Claus',8,3),
  {type:'lectern',x:8,y:4},{type:'plant',x:2,y:1},{type:'plant',x:14,y:1});
for(const y of [6,8,10])for(const x of [2,6,10,13])school.props.push({type:'tier',x,y,level:(y-6)/2});
school.npcs.push({id:'claus',name:'Professor Claus',x:7,y:3,talk:'class',icon:'dot',look:{claus:true}});

const jail=EAST_ZONES.jail;
jail.props.push(fixture('visiting',7,6,'interview','Visiting table · Private interview',8,7),
  {type:'clientchair',x:8,y:5},{type:'visitorchair',x:8,y:7,facing:'n'},
  ...[2,4,11,13].map(x=>({type:'bench',x,y:2,facing:'n'})),{type:'wallclock',x:8,y:0});
jail.npcs.push({id:'visitor',name:'Interviewee',x:8,y:5,talk:'interview',seated:true,icon:'dot',
  look:{suit:'#87513b',shirt:'#ece0d4',tie:'#523839',skin:3,hair:1,hairStyle:5}});

for(const [id,office,title,x] of [['defenders_lobby','defender','Defense',5],['attorneys_lobby','prosecutor','Prosecution',8]]){
  const lobby=EAST_ZONES[id];
  lobby.props.push({type:'entry',x:x-1,y:0,double:x===5},{type:'plant',x:1,y:1},station(2,4,title+' · Intake','files'),{type:'bench',x:7,y:5});
  lobby.portals.push({x,y:1,to:office,station:x===5?'Defense office':'DA’s office',
    label:x===5?'Double doors · Defense office':'Right door · DA’s office',dest:{x:5,y:7}});
  const z=room(office,title+' · '+lobby.name,11,9);
  z.props.push({ ...fixture('worktop',4,4,'case_file',title+' · The missing mineral sample',5,5),plate:title,style:'files'},
    {type:'bookshelf',x:2,y:1,label:'FILES',full:true},{type:'cabinet',x:8,y:1},{type:'plant',x:8,y:5});
  z.portals.push({x:5,y:8,to:id,dest:{x,y:2},label:'Back to reception'});
  EAST_ZONES[office]=z;
}
const studio=EAST_ZONES.newsroom;
studio.props.push(fixture('newsdesk',9,4,'press','TV studio · Go on air',10,5),
  fixture('telecast',2,1,'headlines','Assignment board · Your headlines',3,2),
  station(2,6,'I.R.I.S.'),station(5,8,'P.I.X.'),{type:'studio_cam',x:12,y:7,rail:true},{type:'studio_cam',x:9,y:8});
studio.npcs.push(correspondent('iris',3,5),correspondent('pix',10,3));
const registry=EAST_ZONES.registry;
registry.props.push({...fixture('worktop',4,4,'registry','Verification and question review',5,5),plate:'Registry',style:'files'},
 {type:'plant',x:1,y:2},{type:'plant',x:9,y:2},{type:'bench',x:2,y:6});
registry.npcs.push({id:'clerk',name:'Registry clerk',x:5,y:3,talk:'registry',icon:'dot',look:{robotButler:true}});

for(const [i,id] of FLOORS_WIDGET.entries()){
  if(i===0)continue;
  const z=room(id,'Widget, Inc. · '+['','Sales & MSE','In-house legal','Executive offices','Boardroom'][i],17,13,i===1?'f':'m');
  z.props.push(widgetLift(i+1),{type:'plant',x:15,y:2},{type:'plant',x:1,y:10});
  z.portals.push({x:8,y:12,label:'Express lift · Lobby',to:'widget',dest:{x:3,y:3}});
  EAST_ZONES[id]=z;
}
const sales=EAST_ZONES.widget_sales;
sales.props.push(fixture('market',6,3,'market','MSE · Simulated quotes',8,4));
for(const x of [2,5,10,13])for(const y of [6,9])sales.props.push(station(x,y,'','sales'));
EAST_ZONES.widget_legal.props.push(station(4,3,'Transit','files'),station(11,3,'Claims','files'),
  fixture('boardtable',6,6,'clause','Read the marked shipping clause',8,8));
for(const [i,label] of ['CEO','CFO','CTO','CMO'].entries())
  EAST_ZONES.widget_exec.props.push(station(i%2?11:4,i<2?3:8,label));
EAST_ZONES.widget_board.props.push({type:'boardtable',x:6,y:6,ring:true},
  ...[6,8,10].flatMap(x=>[5,8].map(y=>({type:'clientchair',x,y,facing:y===8?'n':'s'}))));
