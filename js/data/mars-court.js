import { US_BENCH, BENCH_GREETINGS, CHIEF_JUSTICES } from './court.js';

// The route belongs to the seat, the artwork and greeting to the justice.
// These are fictional lines for the robots in the Judicial Dome.
const recess = [
  [[6,12],[7,13],[8,12],[7,11]],
  [[8,9],[7,8],[8,7],[8,10]],
  [[5,6],[6,7],[6,9],[5,8]],
  [[6,3],[6,4],[5,4],[6,5]],
  [[11,5],[10,5],[9,4],[11,3]],
  [[15,4],[16,3],[14,3],[13,4]],
  [[18,6],[19,7],[18,8],[19,5]],
  [[16,8],[15,7],[16,6],[17,7]],
  [[17,12],[18,13],[19,12],[17,10]],
];

export const MARS_JUSTICES = US_BENCH.map((justice, seat) => {
  const circuit = recess[seat];
  const { surname, role } = justice;
  return {
    ...justice, seat, id: 'mars_justice_' + seat, fullName: justice.name,
    name: (role === 'Chief Justice' ? role : 'Justice') + ' ' + surname,
    circuit, greeting: BENCH_GREETINGS[surname],
    talk: 'mars_justice', icon: 'dot',
  };
});

export const COURT_LABELS = { recess: 'Recess', returning: 'All rise', session: 'In session' };
export const COURT_HOURS = 'The Mars court sits from 9 to 10 AM, 11 AM to noon, 1 to 2 PM and 3 to 4 PM.';

const districtWalks = [
  [[8,8],[8,9],[10,9]], [[12,4],[11,4],[11,6]], [[7,5],[5,5],[5,4],[9,4]],
  [[11,9],[11,8],[13,8]], [[14,7],[13,7],[13,5]],
];
export const DISTRICT_VISITORS = [
  ['scj-107','Ruth Bader Ginsburg','Ginsburg',10,8,'Counsel, where in the record do you see unequal treatment?'],
  ['scj-103','Antonin Scalia','Scalia',12,6,'Counsel, which words do you think decide the case?'],
  ['scj-104','Anthony Kennedy','Kennedy',9,5,'Counsel, what freedom does your client stand to lose?'],
  ['scj-108','Stephen Breyer','Breyer',13,9,'Who would carry out your rule, counsel? Walk me through it.'],
  ['scj-101','John Paul Stevens','Stevens',14,5,'Counsel, what is the narrowest question we need to decide?'],
].map(([justiceId,fullName,surname,x,y,greeting],i)=>({
  justiceId,fullName,surname,x,y,greeting,id:justiceId,name:'Justice '+surname,
  wander:true,speed:1.22,route:[[x,y],...districtWalks[i]],
  icon:'dot',talk:'chambers_justice',look:{robotJustice:surname},facing:x>=12?-1:1,
}));

// Use production IDs since several justices share a surname.
export const JUSTICE_AVATARS = new Map([...US_BENCH, ...DISTRICT_VISITORS].map(j => [j.justiceId, j.look]));

// Rotate three visitors at each recess. Both rooms and the firm use the same clock.
const recessGroups = [[0,4,8],[1,5,6],[2,3,7]];
const loungeWalks = [
  [[4,7],[4,4],[5,4],[5,9],[3,9]],
  [[8,3],[6,3],[6,4],[10,4],[10,3]],
  [[13,7],[12,9],[11,9],[12,4],[13,4]],
];
export function chambersGroup(minute) {
  if(courtPeriod(minute)!=='recess')return -1;
  // The final recess lasts until dawn. Keep changing places after adjournment.
  if(minute>=960)return (4+Math.floor((minute-960)/60))%recessTrips.length;
  return [600,720,840].filter(end=>minute>=end).length;
}
export function chamberVisitors(minute) {
  return (recessGroups[chambersGroup(minute)%3]||[]).map((seat,index)=>{
    const route=loungeWalks[index], [x,y]=route[0];
    return {...MARS_JUSTICES[seat],talk:'chambers_justice',x,y,facing:index===2?-1:1,route,wander:true,speed:1.32};
  });
}
const recessTrips=[
  ['great_hall',[1,6],[[[3,5],[3,7],[3,9]],[[5,5],[5,7],[5,9]]]],
  ['law_library',[0,7],[[[4,5],[4,7],[4,9]],[[5,5],[5,7],[5,9]]]],
  ['steakhouse',[5,8],[[[4,4],[4,6],[4,7]],[[7,4],[7,6],[7,7]]]],
  ['law_school',[2,3],[[[4,3],[4,7],[4,9]],[[12,3],[12,7],[12,9]]]],
  ['street',[4,8],[[[63,6],[58,6],[53,6]],[[65,6],[70,6],[75,6]]]],
  ['registry',[0,6],[[[3,3],[3,6],[4,6]],[[7,3],[7,6],[8,6]]]],
];
export const visitorStops=recessTrips.map(([key])=>key);
export function visitingRobots(zone,minute){
  const trip=recessTrips[chambersGroup(minute)];
  if(!trip||zone!==trip[0])return [];
  return trip[1].map((seat,index)=>{
    const justice=MARS_JUSTICES[seat],route=trip[2][index], [x,y]=route[0];
    return {...justice,talk:'chambers_justice',roaming:true,x,y,route,wander:true,speed:1.45,
      look:{robotJustice:justice.surname},facing:index?-1:1};
  });
}
export function justiceZone(id,minute) {
  if(CHIEF_JUSTICES.some(j=>j.justiceId===id))return 'great_hall';
  if(DISTRICT_VISITORS.some(j=>j.justiceId===id))return 'judges_chambers';
  const seat=MARS_JUSTICES.findIndex(j=>j.justiceId===id);
  const group=chambersGroup(minute);
  if(seat<0 || group<0)return null;
  if(recessTrips[group][1].includes(seat))return recessTrips[group][0];
  return recessGroups[group%3].includes(seat)?'supreme_chambers':'courtroom';
}

// Use the same local sol as the HUD. A ten-minute call gives the judges
// about eight real seconds to walk back, including the last lap of the aisle.
export function courtPeriod(minute) {
  for (const start of [540, 660, 780, 900]) {
    if (minute >= start && minute < start + 60) return 'session';
    if (minute >= start - 10 && minute < start) return 'returning';
  }
  return 'recess';
}

// Unique per schedule interval within a sol, even after a suspended tab
// skips several sessions or a full cycle of the evening visitor groups.
export function courtRotation(minute) {
  if (minute < 530) return 0;
  return Math.floor(minute/60)*2 + (courtPeriod(minute)==='returning' ? 1 : 0);
}

// Tile row behind the three sloping faces, relative to the bench origin.
export function chairRow(seat) {
  return -.30 + Math.max(0, Math.abs(seat - 4) - 1.5) * .11;
}
