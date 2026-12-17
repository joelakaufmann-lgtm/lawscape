import { connectedRooms } from '../world/zones.js';
import { firmFloor } from '../data/firm.js';
import { CAMPUS } from '../data/campus.js';

// Projected thresholds in the 1360 × 768 survey plate, in percent.
const thresholds={"office":[24.47,38.15],"tailor":[26.73,39.72],"lobby":[28.09,40.67],"great_hall":[33.96,42.24],"sidebar":[36.67,46.65],"steakhouse":[39.83,48.86],"law_library":[41.64,50.12],"datacenter":[43.45,51.38],"barbershop":[45.71,52.95],"depot":[47.06,53.9],"lq_lobby":[49.32,55.47],"district_court":[53.39,58.31],"widget":[57,60.83],"law_school":[60.62,63.35],"jail":[63.78,65.55],"defenders_lobby":[66.49,67.44],"attorneys_lobby":[69.2,69.33],"newsroom":[72.36,71.54],"registry":[75.08,73.43]};
export function itinerary(from,to) {
  const seen=new Set([from]), queue=[[from]];
  for(const path of queue){
    const here=path.at(-1);
    if(here===to)return path;
    for(const id of Object.keys(CAMPUS)){
      if(seen.has(id)||!connectedRooms(here,id))continue;
      // The lift stops at the residential hallway before a public apartment.
      if(here==='lobby'&&id==='apartment')continue;
      seen.add(id);queue.push([...path,id]);
    }
  }
  return [];
}
export function mapPoint(id){
  return thresholds[itinerary('street',id)[1]]||[50,50];
}
export function entrance(room,destination,ownFloor=true,suite=false,guest=false) {
  const here=room.id;
  let next=itinerary(here,destination)[1];
  if(here===destination&&!guest&&!room.mansion&&(here!=='hallway'||ownFloor))return null;
  if(room.mansion||guest&&here==='apartment')next=room.portals[0].to;
  else if(here==='hallway'&&!ownFloor&&['apartment','hallway'].includes(destination))next='hallway';
  if(suite&&destination==='apartment'&&['lobby','hallway'].includes(here))next='apartment';
  if(!next)return null;
  let door=room.portals.find(p=>p.to===next);
  let prop;
  if(here.startsWith('lq_')&&next.startsWith('lq_'))door=room.portals.find(p=>p.lift);
  else if(firmFloor(here)&&firmFloor(next))prop=room.props.find(p=>p.interact?.action==='firm_lift');
  else if(here.startsWith('widget')&&next.startsWith('widget')){
    prop=room.props.find(p=>p.interact?.action==='widget_lift');
  }else if(!door&&['hallway','lobby'].includes(here)){
    prop=room.props.find(p=>next==='apartment'&&!suite ? p.type==='aptdoor'&&p.mine : p.interact?.action==='elevator');
  }
  const target=prop||door;
  if(!target)return null;
  const lift=door?.lift||['widget_lift','firm_lift','elevator'].includes(prop?.interact?.action);
  return {next,target,prop,lift,label:door?.villaRoom ? door.label : (lift?'Lift → ':'Walk to ')+CAMPUS[next][1]};
}
