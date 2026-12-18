// Stable service numbers. First four returning jurors, 21 other cast members and 75 residents.
export const JURY_POOL = [
  {"num":"J001","id":"juror_still","name":"Noor","job":"Returning juror","place":"District Court","check":"Have you seen another version of the Gate 4 photo?","look":{"skin":4,"hair":2,"hairStyle":4,"suit":"#446978","tie":"#efbb78"}},
  {"num":"J002","id":"juror_receipt","name":"Sol","job":"Returning juror","place":"District Court","check":"Did you review this order before coming to court?","look":{"skin":1,"hair":1,"hairStyle":8,"suit":"#96534d","tie":"#efe3cb"}},
  {"num":"J003","id":"juror_witness","name":"Paz","job":"Returning juror","place":"District Court","check":"Have you discussed the crossing with Hem?","look":{"skin":5,"hair":0,"hairStyle":2,"suit":"#305a47","tie":"#a5d6cc"}},
  {"num":"J004","id":"juror_rule","name":"Ivo","job":"Returning juror","place":"District Court","check":"Have you already decided how Gate Rule 4 applies here?","look":{"skin":2,"hair":4,"hairStyle":6,"suit":"#574872","tie":"#d4cbec"}},
  {"num":"J005","id":"grill_waiter","name":"Copper","job":"Robot waiter","place":"Mothership Cafe","check":"Serve anyone connected to this shipment?","look":{"robotWaiter":true}},
  {"num":"J006","id":"juris_barber","name":"Flo","job":"Robot barber","place":"Barber Shop","check":"Hear a first-hand account at the shop?","look":{"robotBarber":true}},
  {"num":"J007","id":"sidebar_host","name":"B.A.R.T.","job":"Bartender","place":"Shannon’s","check":"Hear counsel discuss this case at Shannon’s?","look":{"robotButler":true}},
  {"num":"J008","id":"claus","name":"Professor Jev","job":"Law professor","place":"Law School","check":"Teach or advise on this specific dispute?","look":{"professor":true}},
  {"num":"J009","id":"clerk","name":"A.D.A.","job":"State Bar registry clerk","place":"State Bar of Mars","check":"Handle records for either side here?","look":{"robotButler":true}},
  {"num":"J010","id":"mara_calder","name":"Mara Calder","job":"Mining Supervisor","place":"Data Center","check":"Supervise any of these goods or scanners?","look":{"robotCrew":"mara","workwear":"mining","suit":"#bf5425","shirt":"#243e4a","hardHat":true,"boots":true}},
  {"num":"J011","id":"builder0","name":"Rivet","job":"Chassis fitter","place":"District chambers","check":"Service a machine used at Gate 4?","look":{"robotTech":true}},
  {"num":"J012","id":"builder1","name":"Torque","job":"Arm technician","place":"District chambers","check":"Work on the cart in the photo?","look":{"robotTech":true}},
  {"num":"J013","id":"builder2","name":"Head technician","job":"Assembly technician","place":"District chambers","check":"Test this camera or brief the trial judge?","look":{"robotTech":true}},
  {"num":"J014","id":"dc_tech","name":"W.A.T.T.","job":"Facilities technician","place":"Data Center","check":"Recover any Gate 4 data?","look":{"robotTech":true}},
  {"num":"J015","id":"demo_counsel","name":"Avery Quill","job":"Counsel for Penrose","place":"Firm conference room","check":"Advise Widget on the cloth order?","look":{"suit":"#4a3a5c","gender":"nonbinary","skin":1,"hair":2,"hairStyle":1,"eye":1,"glasses":true}},
  {"num":"J016","id":"demo_defend","name":"Dana Okafor","job":"Operations Manager, Juris Stationers","place":"Firm conference room","check":"Print this receipt or process the order?","look":{"suit":"#5a6b4a","gender":"female","skin":4,"hair":0,"hairStyle":3,"eye":0}},
  {"num":"J017","id":"demo_take","name":"Morgan Penrose","job":"Plaintiff · trial attorney","place":"Firm conference room","check":"Represent a party in this matter?","look":{"suit":"#2b2b33","gender":"male","skin":2,"hair":3,"hairStyle":0,"eye":2,"facialHair":1}},
  {"num":"J018","id":"goodman_counsel","name":"Beth Butcher","job":"Trial counsel","place":"Firm conference room","check":"Interview Hem about the parcel?","look":{"suit":"#a1121f","gender":"female","skin":5,"hair":0,"hairStyle":4,"eye":0}},
  {"num":"J019","id":"goodman_defend","name":"Gina Goodman","job":"Neighbour · eyewitness","place":"Firm conference room","check":"See the gate from your own window?","look":{"suit":"#b06a72","gender":"female","skin":0,"hair":5,"hairStyle":3,"eye":1}},
  {"num":"J020","id":"benson_counsel","name":"James Boone","job":"Trial counsel","place":"Firm conference room","check":"Advise on this particular crossing?","look":{"suit":"#8a6f4d","gender":"male","skin":2,"hair":3,"hairStyle":0,"eye":1,"facialHair":2}},
  {"num":"J021","id":"benson_defend","name":"Bobby “Big Rig” Benson","job":"Rover Driver","place":"Shipping Depot","check":"Drive this cart or handle this shipment?","look":{"robotCrew":"bobby","workwear":"freight","suit":"#415263","shirt":"#5d3c34","hat":"cap","boots":true,"silhouette":"relaxed"}},
  {"num":"J022","id":"cross_counsel","name":"Jeff Jones","job":"Trial counsel","place":"Firm conference room","check":"Review a security file on this incident?","look":{"suit":"#4a4f57","gender":"male","skin":1,"hair":3,"hairStyle":5,"eye":1,"glasses":true}},
  {"num":"J023","id":"cross_defend","name":"Calvin Cross","job":"Security guard, Nightwatch Security","place":"Firm conference room","check":"Work a shift at this checkpoint?","look":{"suit":"#223354","gender":"male","skin":5,"hair":0,"hairStyle":0,"eye":0}},
  {"num":"J024","id":"deeds_counsel","name":"Federico Moreno Mendoza","job":"Trial counsel","place":"Firm conference room","check":"Represent the shop owner here?","look":{"suit":"#33363e","gender":"male","skin":3,"hair":0,"hairStyle":0,"eye":0,"facialHair":2}},
  {"num":"J025","id":"deeds_defend","name":"Darla Deeds","job":"Listing agent, Deeds Realty","place":"Firm conference room","check":"Manage the shop or checkpoint premises?","look":{"suit":"#a11f68","gender":"female","skin":0,"hair":2,"hairStyle":1,"eye":1}},
  {"num":"J026","id":"resident_001","name":"Mei Soto","job":"Orchard keeper","place":"Greenhouse Pod","check":"Did you handle any plants from the shipment?","look":null},
  {"num":"J027","id":"resident_002","name":"Hal Brindle","job":"Pollination technician","place":"Greenhouse Pod","check":"Did you identify the spores for Customs?","look":null},
  {"num":"J028","id":"resident_003","name":"Anika Vale","job":"Soil analyst","place":"Greenhouse Pod","check":"Were you asked to test residue from this cart?","look":null},
  {"num":"J029","id":"resident_004","name":"Otis Park","job":"Pump mechanic","place":"Greenhouse Pod","check":"Did you repair equipment used to move the parcel?","look":null},
  {"num":"J030","id":"resident_005","name":"Imani West","job":"Seed librarian","place":"Greenhouse Pod","check":"Did you issue any seeds to Widget for this order?","look":null},
  {"num":"J031","id":"resident_006","name":"Nell Duarte","job":"Grow light designer","place":"Greenhouse Pod","check":"Were you asked to assess the light in the photo?","look":null},
  {"num":"J032","id":"resident_007","name":"Fenn Wu","job":"Harvest planner","place":"Greenhouse Pod","check":"Was this cart on your harvest schedule?","look":null},
  {"num":"J033","id":"resident_008","name":"Reva Bell","job":"Rootstock grafter","place":"Greenhouse Pod","check":"Did anyone ask you to source restricted stock?","look":null},
  {"num":"J034","id":"resident_009","name":"Tomas Flint","job":"Compost operator","place":"Greenhouse Pod","check":"Did you inspect the hidden material after the crossing?","look":null},
  {"num":"J035","id":"resident_010","name":"Uma Doss","job":"Irrigation surveyor","place":"Greenhouse Pod","check":"Did you work near the checkpoint that day?","look":null},
  {"num":"J036","id":"resident_011","name":"Lena Kass","job":"Building manager","place":"The Tudor","check":"Does either party pay you to manage property?","look":null},
  {"num":"J037","id":"resident_012","name":"Ira Birch","job":"Lift inspector","place":"The Tudor","check":"Did your lift carry this cart before inspection?","look":null},
  {"num":"J038","id":"resident_013","name":"Ren Aoki","job":"Night concierge","place":"The Tudor","check":"Did you sign for a delivery linked to this order?","look":null},
  {"num":"J039","id":"resident_014","name":"Mina Das","job":"Furniture maker","place":"The Tudor","check":"Did your workshop order any of this cloth?","look":null},
  {"num":"J040","id":"resident_015","name":"Dev Kohli","job":"Door technician","place":"The Tudor","check":"Were you called to fix a door at Gate 4?","look":null},
  {"num":"J041","id":"resident_016","name":"Vera Ames","job":"Mural painter","place":"The Tudor","check":"Did you use the gate image for a mural?","look":null},
  {"num":"J042","id":"resident_017","name":"Emil Moss","job":"Piano tutor","place":"The Tudor","check":"Have you worked privately for either witness?","look":null},
  {"num":"J043","id":"resident_018","name":"Tess Kline","job":"Air filter fitter","place":"The Tudor","check":"Did you examine the filters at the checkpoint?","look":null},
  {"num":"J044","id":"resident_019","name":"Oren Solis","job":"Window washer","place":"The Tudor","check":"Did you clean Hem’s window around the time of the crossing?","look":null},
  {"num":"J045","id":"resident_020","name":"Etta Lim","job":"Rooftop gardener","place":"The Tudor","check":"Did anyone offer you plants from this shipment?","look":null},
  {"num":"J046","id":"resident_021","name":"Luz Ortiz","job":"Rare books curator","place":"Law Library","check":"Did you help authenticate the signature on this receipt?","look":null},
  {"num":"J047","id":"resident_022","name":"Theo Ash","job":"Bookbinder","place":"Law Library","check":"Were you asked to bind the shipment records?","look":null},
  {"num":"J048","id":"resident_023","name":"Arun Webb","job":"Archive technician","place":"Law Library","check":"Did you retrieve archived footage from Gate 4?","look":null},
  {"num":"J049","id":"resident_024","name":"Zoe Liang","job":"Reading room host","place":"Law Library","check":"Did you hear a witness discussing this matter in the reading room?","look":null},
  {"num":"J050","id":"resident_025","name":"Fern Malik","job":"Map restorer","place":"Law Library","check":"Did you help anyone map the carrier’s route?","look":null},
  {"num":"J051","id":"resident_026","name":"Inez Reed","job":"Braille transcriber","place":"Law Library","check":"Did you prepare an accessible copy of these exhibits?","look":null},
  {"num":"J052","id":"resident_027","name":"Jules Ford","job":"Acquisitions clerk","place":"Law Library","check":"Did your desk buy cloth under this order?","look":null},
  {"num":"J053","id":"resident_028","name":"Kian Ross","job":"Catalog editor","place":"Law Library","check":"Did you catalog the original photo?","look":null},
  {"num":"J054","id":"resident_029","name":"Bela Torres","job":"Conservation lead","place":"Law Library","check":"Did you examine the ink or paper of Exhibit A?","look":null},
  {"num":"J055","id":"resident_030","name":"Hugo Frey","job":"Reference librarian","place":"Law Library","check":"Have you researched this case for either lawyer?","look":null},
  {"num":"J056","id":"resident_031","name":"Aya Knight","job":"Pool attendant","place":"Beach Front Villas","check":"Did you accept towels made from this shipment?","look":null},
  {"num":"J057","id":"resident_032","name":"Niko Shea","job":"Sail instructor","place":"Beach Front Villas","check":"Did you order sailcloth from the defendant?","look":null},
  {"num":"J058","id":"resident_033","name":"Ada Cho","job":"Water sampler","place":"Beach Front Villas","check":"Did you test samples taken from the hidden parcel?","look":null},
  {"num":"J059","id":"resident_034","name":"Elsa Dunn","job":"Shade installer","place":"Beach Front Villas","check":"Was any of the fabric destined for your shade project?","look":null},
  {"num":"J060","id":"resident_035","name":"Remy Flores","job":"Ferry scheduler","place":"Beach Front Villas","check":"Did you arrange transport for the cart?","look":null},
  {"num":"J061","id":"resident_036","name":"Gus Yoon","job":"Tile setter","place":"Beach Front Villas","check":"Did Widget sponsor your installation at the villas?","look":null},
  {"num":"J062","id":"resident_037","name":"Pia Bakshi","job":"Swim instructor","place":"Beach Front Villas","check":"Has a witness hired you for regular lessons?","look":null},
  {"num":"J063","id":"resident_038","name":"Dion Cole","job":"Lifeguard","place":"Beach Front Villas","check":"Were you asked to locate the carrier after the crossing?","look":null},
  {"num":"J064","id":"resident_039","name":"Lina Wolfe","job":"Shoreline planner","place":"Beach Front Villas","check":"Did your project depend on a permit tied to this order?","look":null},
  {"num":"J065","id":"resident_040","name":"Benji Kemp","job":"Kayak repairer","place":"Beach Front Villas","check":"Did you lend a cart for the cloth delivery?","look":null},
  {"num":"J066","id":"resident_041","name":"Zara Nadir","job":"Pastry chef","place":"Mothership Cafe","check":"Did you receive ingredients from the same parcel?","look":null},
  {"num":"J067","id":"resident_042","name":"Ike Lane","job":"Coffee roaster","place":"Mothership Cafe","check":"Did you share freight space with this order?","look":null},
  {"num":"J068","id":"resident_043","name":"Sana King","job":"Menu illustrator","place":"Mothership Cafe","check":"Did you see the image while designing material for Widget?","look":null},
  {"num":"J069","id":"resident_044","name":"Cal Mossman","job":"Kitchen porter","place":"Mothership Cafe","check":"Were you unloading deliveries near Gate 4?","look":null},
  {"num":"J070","id":"resident_045","name":"Milo Dean","job":"Bread baker","place":"Mothership Cafe","check":"Did a supplier mention hiding anything in this order?","look":null},
  {"num":"J071","id":"resident_046","name":"Jo Tan","job":"Dishwasher","place":"Mothership Cafe","check":"Did you see a red-sealed package during your shift?","look":null},
  {"num":"J072","id":"resident_047","name":"Nia Parks","job":"Table host","place":"Mothership Cafe","check":"Did either lawyer discuss the shipment at a table you served?","look":null},
  {"num":"J073","id":"resident_048","name":"Sasha Holt","job":"Green tea buyer","place":"Mothership Cafe","check":"Did you inspect a parcel of plant material tied to this case?","look":null},
  {"num":"J074","id":"resident_049","name":"Kei Silva","job":"Supper cook","place":"Mothership Cafe","check":"Were you asked to store this parcel in the kitchen?","look":null},
  {"num":"J075","id":"resident_050","name":"Ollie Hsu","job":"Cold room mechanic","place":"Mothership Cafe","check":"Did you check storage records for the investigators?","look":null},
  {"num":"J076","id":"resident_051","name":"Priya Bedi","job":"Transit planner","place":"Juris Avenue","check":"Did you reroute the cart before the crossing?","look":null},
  {"num":"J077","id":"resident_052","name":"Lee Ayala","job":"Sign painter","place":"Juris Avenue","check":"Did you have a view of the gate while painting nearby?","look":null},
  {"num":"J078","id":"resident_053","name":"Mavis Choi","job":"Crosswalk technician","place":"Juris Avenue","check":"Did you service the crossing signal that day?","look":null},
  {"num":"J079","id":"resident_054","name":"Alma Grant","job":"Florist","place":"Juris Avenue","check":"Were you offered any spores from this shipment?","look":null},
  {"num":"J080","id":"resident_055","name":"Nico Hoyt","job":"Cycle mechanic","place":"Juris Avenue","check":"Did you work on the wheels of the cart in Exhibit B?","look":null},
  {"num":"J081","id":"resident_056","name":"Teo Stein","job":"Clock repairer","place":"Juris Avenue","check":"Did you set the clock on the checkpoint camera?","look":null},
  {"num":"J082","id":"resident_057","name":"Jaya Rao","job":"Tunnel cartographer","place":"Juris Avenue","check":"Did you help trace this cart through the tunnels?","look":null},
  {"num":"J083","id":"resident_058","name":"Samira Dale","job":"Street photographer","place":"Juris Avenue","check":"Did you photograph the crossing yourself?","look":null},
  {"num":"J084","id":"resident_059","name":"Ray Lin","job":"Newsstand operator","place":"Juris Avenue","check":"Did you distribute a report naming the carrier?","look":null},
  {"num":"J085","id":"resident_060","name":"Esme Frost","job":"Optician","place":"Juris Avenue","check":"Did you advise anyone about what Hem could see?","look":null},
  {"num":"J086","id":"resident_061","name":"Eli Costa","job":"Cooling specialist","place":"Data Center","check":"Did the gate camera depend on cooling equipment you serviced?","look":null},
  {"num":"J087","id":"resident_062","name":"Bea Moon","job":"Network planner","place":"Data Center","check":"Did you inspect how the still reached Customs?","look":null},
  {"num":"J088","id":"resident_063","name":"Soren Finn","job":"Cable splicer","place":"Data Center","check":"Did you repair the camera connection after the crossing?","look":null},
  {"num":"J089","id":"resident_064","name":"Laila Cruz","job":"Power scheduler","place":"Data Center","check":"Did you review power records for this checkpoint?","look":null},
  {"num":"J090","id":"resident_065","name":"Jin Barlow","job":"Backup technician","place":"Data Center","check":"Did you restore an earlier copy of the still?","look":null},
  {"num":"J091","id":"resident_066","name":"Tara Quinn","job":"Vent inspector","place":"Data Center","check":"Could you see the crossing from your inspection platform?","look":null},
  {"num":"J092","id":"resident_067","name":"Ellis Roan","job":"Grid dispatcher","place":"Data Center","check":"Were you asked to explain any outage at Gate 4?","look":null},
  {"num":"J093","id":"resident_068","name":"Ari Kim","job":"Dust monitor","place":"Data Center","check":"Did you collect particles from the blue cloth?","look":null},
  {"num":"J094","id":"resident_069","name":"Maya Noel","job":"Battery engineer","place":"Data Center","check":"Did you test the cart’s power supply for investigators?","look":null},
  {"num":"J095","id":"resident_070","name":"Ravi Wade","job":"Hardware recycler","place":"Data Center","check":"Did you handle the original camera after it was removed?","look":null},
  {"num":"J096","id":"resident_071","name":"Kit Page","job":"Darts steward","place":"Shannon’s","check":"Did anyone in your league discuss witnessing the crossing?","look":null},
  {"num":"J097","id":"resident_072","name":"Nellie Roy","job":"Stage manager","place":"Shannon’s","check":"Did you order blue cloth for the stage from Widget?","look":null},
  {"num":"J098","id":"resident_073","name":"Quinn Mateo","job":"Pianist","place":"Shannon’s","check":"Did a witness discuss the parcel with you during a set break?","look":null},
  {"num":"J099","id":"resident_074","name":"Wren Ellis","job":"Glassblower","place":"Shannon’s","check":"Did you receive a packing request tied to this order?","look":null},
  {"num":"J100","id":"resident_075","name":"Suki Hart","job":"Sound engineer","place":"Shannon’s","check":"Did you record anyone talking about the crossing?","look":null},
];

// Use the same wardrobe as the proposal. Appearance has no role in the draw.
for (const [i,person] of JURY_POOL.slice(25).entries()) {
  person.look = {
    skin:(i*3+2)%7, hair:(i*7+2)%18, hairStyle:(5*i+1)%9,
    suit:['#493767','#256777','#3b5951','#9d4039','#224270','#936439','#835270','#424956'][i%8],
    tie:['#f9cc7f','#c8ece1','#f3bbb9','#f3e2b6','#d47f5b'][i%5], glasses:i%6===0,
  };
}
export const jurors = new Map(JURY_POOL.map(p=>[p.num,p]));
export const causes = [
  ['Connection','I share a home with a witness.','A close personal connection could affect independence.'],
  ['Outside information','I have read a private account of this crossing. I cannot set that aside.','The panel must use only the evidence admitted here.'],
  ['Financial interest','I have a financial stake in the result of this case.','A direct stake in the outcome disqualifies a juror.'],
  ['Fixed opinion','I have already decided the case. Nothing could change my mind.','Each juror must be open to the evidence.'],
];

// Fictional scenario flags vary by hearing, never by identity. Store a compact
// snapshot with the hearing so a reconnect cannot reroll the panel.
export function summon(seed=crypto.getRandomValues(new Uint32Array(1))[0],available=JURY_POOL) {
  let n=seed;
  function shuffle(list) {
    for(let i=list.length-1;i>0;i--){
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      const j=Math.floor((n/4294967296)*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  const queue=shuffle([...new Set(available.map(p=>p.num).filter(id=>jurors.has(id)))]);
  const roll=queue.slice(0,15);
  const flagged=shuffle(roll.slice(0,11)).slice(0,2+seed%3);
  const conflicts=Object.fromEntries(flagged.map((id,i)=>[id,(seed+i)%causes.length]));
  const seats=queue.filter(id=>!Object.hasOwn(conflicts,id)).slice(0,11);
  if(seats.length<11)return null;
  return {seed,roll,conflicts,seats,rulings:[],excused:[]};
}

export function seatChange(state,move,side,now) {
  const p=state.panel;
  if(!p || p.adjourned || !['da','defense'].includes(side))return null;
  if(move==='alternate'){
    if(state.step==='call')return null;
    const seats=p.seats.slice(), index=(p.seed+4*p.excused.length)%9;
    const excused=[...p.excused,seats[index]];
    const alternate=seats.splice(9,1)[0];
    if(alternate)seats[index]=alternate;
    else seats.splice(index,1);
    return {...state,rev:state.rev+1,at:now,jury:alternate?state.jury:null,panel:{...p,seats,excused,adjourned:!alternate}};
  }
  if(state.step!=='call'||typeof move!=='string')return null;
  const [id,reason,...extra]=move.split('-');
  if(extra.length||!p.roll.includes(id)||!['0','1','2','3'].includes(reason)||p.rulings.some(r=>r.id===id))return null;
  return {...state,rev:state.rev+1,at:now,panel:{...p,rulings:[...p.rulings,{id,side,reason:+reason}]}};
}

// Off-duty encounters rotate at the start of a visit. The greenhouse team
// visits the Data Center and the beach crew meets by the east end of the avenue.
export const neighborhoodStops=[
  ['datacenter',4,12,'Greenhouse Pod','Our orchard gets its water through a channel in the ice.'],
  ['lobby',6,3,'The Tudor','I know this building by the sound of its elevator.'],
  ['law_library',11,11,'Law Library','I come here for the old maps of the dome.'],
  ['street',121,14,'Beach Front Villas','The water looks different under the dome at sunset.'],
  ['steakhouse',4,7,'Mothership Cafe','Copper remembers every order, even on a busy shift.'],
  ['street',54,10,'Juris Avenue','The avenue is quiet once you step off the main crossing.'],
  ['datacenter',14,12,'Data Center','When the fans change pitch, everyone looks up.'],
  ['sidebar',4,9,'Shannon’s','I like a seat where I can hear the jukebox.'],
];

export function neighbors(zone,minute,onDuty=[]) {
  const visitors=[];
  for(const [location,x,y,place,line] of neighborhoodStops){
    if(zone!==location)continue;
    const group=JURY_POOL.filter(p=>p.id.startsWith('resident_')&&p.place===place&&!onDuty.includes(p.num));
    if(!group.length)continue;
    const p=group[Math.floor(minute/30)%group.length];
    visitors.push({id:p.id,name:p.name,look:p.look,x,y,talk:'about',icon:'dot',
      line:p.job+' · '+p.place+'. '+line+' If I’m called for jury duty, you’ll find me at the District Court.'});
  }
  return visitors;
}

export function journalId(person){
  if(person.id==='benson_defend')return person.id;
  const [file,role]=person.id.split('_');
  if(role==='counsel')return 'counsel_'+file;
  if(role==='defend'||role==='take')return 'witness_'+file+(role==='take'?'_take':'');
  return person.id;
}
