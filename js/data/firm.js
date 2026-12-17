// Stable room IDs keep existing saves, meetings and desk assignments intact.
// Lift arrivals stand one tile in front of the brass doors, clear of furniture.
// Each bay runs from the floor to the cornice. Its offset from (x, 0)
// follows that room's wall in projected pixels, before camera zoom.
export const FIRM_FLOORS = [
  { id:'office', name:'Lobby', x:12, bay:{dx:-2.5,dy:7,w:76,h:190,mat:36}, detail:'Reception · Associates’ side entrance · Street' },
  { id:'conference_room', name:'Conference Room', x:9, bay:{dx:-5.5,dy:8.5,w:77,h:176,mat:60}, detail:'Depositions · Exhibit display' },
  { id:'linda_office', name:'Linda Firestone’s Office', x:7, bay:{dx:-11.5,dy:14,w:78,h:161,mat:38}, detail:'Partner · Case assignments' },
  { id:'corner_office', name:'Jim Hardsell’s Office', x:8, bay:{dx:-9.5,dy:0,w:80,h:170,mat:46}, detail:'Managing partner' },
].map((floor,i)=>({...floor,number:i+1,landing:{x:floor.x,y:1}}));

export function firmFloor(id) {
  return FIRM_FLOORS.find(f=>f.id===id);
}

export function firmLift(id) {
  const floor=firmFloor(id);
  return {type:'elevator',x:floor.x,y:0,bay:floor.bay,level:floor.number,interact:{
    action:'firm_lift',label:'Hardsell & Firestone · Elevator · Floor '+floor.number,standAt:floor.landing,
  }};
}
