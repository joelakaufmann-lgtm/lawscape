import { CAMPUS } from '../data/campus.js';
import { itinerary, mapPoint } from './route.js';

// Percentage positions for callouts on the full survey plate. The leader
// lines terminate at each building's street door, shared by all its floors.
export const mapStops=[
  ['office','Firm',10,19],
  ['tailor','Tailor',13,54],
  ['lobby','Tudor',27,72],
  ['great_hall','Supreme Court',35,15],
  ['law_library','Library',42,80],
  ['lq_lobby','LQ HQ',62,27],
  ['district_court','District Court',55,89],
  ['widget','Widget',69,39],
  ['law_school','Law School',84,52],
  ['registry','State Bar',87,87],
];
const entranceOf=id=>itinerary('street',id)[1]||'street';
export function buildingRooms(id){
  const entrance=entranceOf(id);
  return Object.keys(CAMPUS).filter(room=>entranceOf(room)===entrance);
}

export function mountTravelMap(survey,from,choose){
  const atlas=survey.querySelector('.atlas');
  const rooms=survey.querySelector('.map-rooms');
  const [origin,pin]=atlas.querySelectorAll('i');
  function point(mark,id){
    const [x,y]=mapPoint(id);
    mark.style.left=x+'%';mark.style.top=y+'%';
  }
  function stopButton(parent,id,label){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;
    b.setAttribute('aria-label',CAMPUS[id][1]);
    b.onclick=()=>choose(id);
    parent.append(b);return b;
  }
  point(origin,from);
  const lines=atlas.querySelector('svg');
  const stops=mapStops.map(([id,label,left,top])=>{
    const [x,y]=mapPoint(id);
    const line=document.createElementNS(lines.namespaceURI,'path');
    line.setAttribute('d','M'+left+' '+top+' L'+x+' '+y);
    const b=stopButton(atlas,id,label);
    b.style.left=left+'%';b.style.top=top+'%';b.dataset.mapStop=id;
    line.classList.toggle('map-extra',!['office','great_hall','lq_lobby','district_court','registry'].includes(id));
    if(line.classList.contains('map-extra'))b.classList.add('map-extra');
    lines.append(line);
    return {id,line,b};
  });

  return id=>{
    point(pin,id);pin.hidden=from===id;
    const entrance=entranceOf(id);
    for(const stop of stops){
      stop.b.setAttribute('aria-pressed',String(stop.id===entrance));
      stop.line.classList.toggle('selected',stop.id===entrance);
    }
    rooms.replaceChildren();
    for(const key of buildingRooms(id)){
      if(key===id)continue;
      stopButton(rooms,key,CAMPUS[key][1].replace(/^LQ /,'').replace(/^Judge’s Chambers · .+$/,'Chambers'));
    }
    rooms.hidden=!rooms.childElementCount;
  };
}
