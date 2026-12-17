// Printable names, destinations, and paired elevations for each interior.
// Each plate has four straight-on elevations ordered left-to-right, top-to-bottom.
export const DISTRICTS = {
  campus: 'Mars campus', east:'East garden district', tower:'Widget, Inc.', firm: 'Hardsell & Firestone', courts: 'Courts',
  tudor: 'The Tudor', leisure: 'After hours',
};
export const CAMPUS = {
  street:          ['campus', 'The Judicial Dome', 'Dome & gardens', null, null, 0, 'avenue'],
  law_library:     ['campus', 'Law Library', 'Rules & case studies', 'archive0', 'archive1', 247, 'library'],
  lq_lobby:        ['campus', 'LQ HQ Lobby', 'Founders & admissions', 'social3', 'archive2', 215, 'lobby-vista'],
  lq_hq:           ['campus', 'LQ Observatory', 'Ask LQ-AI & globe', 'social3', 'archive2', 215, 'observatory'],
  lq_lab:          ['campus', 'LQ Laboratory', 'Interactive LQAI exhibits', 'chambers2','chambers3',222],
  lq_conference:   ['campus', 'LQ Conference Room', 'LQ Archive & committee replay','chambers3','chambers3',224],
  lq_regulatory:   ['campus', 'Ray’s Regulatory Room', 'Global Regulatory Map · techieray','archive2','chambers3',254],
  datacenter:      ['campus', 'Data Center', 'Mara’s tour & operations', 'justice3', 'archive2', 196],
  law_school: ['east','Law School','Professor Jev · Ethics quiz & missing mugs','district0','district0',252],
  jail: ['east','Jail','Private interviews','district1','district1',178],
  defenders_lobby: ['east','Public Defenders Office of Mars','Double doors on the right','chambers0','chambers1',180],
  defender: ['east','Defense office','Nora · Case law','archive0','firm1',180],
  attorneys_lobby: ['east','District Attorneys Office of Mars','Call Mateo · Case law','chambers0','chambers1',180],
  prosecutor: ['east','DA’s office','Charges & witnesses','chambers1','chambers0',188],
  newsroom: ['east','MBC','TV studio & Earth dispatches','district2','district2',241],
  registry: ['east','State Bar of Mars','Credentials & question reviews','chambers1','chambers1',188],
  widget_sales: ['tower','2 · Sales & MSE','Martian Stock Exchange','widgetoffice0','archive2',206],
  widget_legal: ['tower','3 · In-house legal','Shipping agreement','firm3','widgetoffice1',198],
  widget_exec: ['tower','4 · Executive offices','Leadership floor','widgetoffice1','widgetoffice0',215],
  widget_board: ['tower','5 · Boardroom','Dome panorama','district3','district3',237],
  widget:          ['tower', 'Widget, Inc.', '1 · Lobby & delivery preview', 'widgetoffice0', 'widgetoffice1', 225, 'widget'],
  office:          ['firm', 'Law Office', '1 · Lobby & upgrades', 'archive3', 'firm0', 197],
  corner_office:   ['firm', 'Jim’s Office', '4 · Managing partner', 'archive0', 'firm1', 175],
  linda_office:    ['firm', 'Linda’s Office', '3 · Assignments & zen garden', 'firm2', 'archive3', 168],
  conference_room: ['firm', 'Conference Room', '2 · Practice a deposition', 'firm3', 'social2', 177],
  associates:      ['firm', 'Associates’ Floor', 'Desks & billable hours', 'archive3', 'social2', 203],
  great_hall:      ['courts', 'Great Hall', 'Chief Justices', 'justice0', 'justice0', 240],
  courtroom:       ['courts', 'Supreme Court of Mars', 'Meet the nine justices', 'justice0', 'justice1', 275],
  supreme_chambers:['courts','Judge’s Chambers · Supreme Court','Meet the justices at recess','chambers1','chambers0',210],
  judges_chambers: ['courts','Judge’s Chambers · District Court','Five former Justices & judicial assembly','justice2','widgetoffice0',200],
  district_court:  ['courts', 'District Court of Mars', 'Trial courtroom', 'justice2', 'justice2', 240],
  lobby:           ['tudor', 'Tudor Lobby', 'Lift & residents', 'tudor0', 'tudor1', 162],
  hallway:         ['tudor', 'Your Floor', 'Apartment doors', 'tudor0', 'tudor1', 142],
  apartment:       ['tudor', 'Apartment', 'Rest, wardrobe & paintings', 'tudor2', 'tudor-fallback1', 170],
  sidebar:         ['leisure', 'Shannon’s', 'Jukebox, darts, drinks & arcade', 'social1', 'tudor1', 195],
  steakhouse:      ['leisure', 'Mothership Cafe', 'Vegan kitchen', 'tudor1', 'social0', 183, 'mothership'],
  depot:           ['tudor', 'Shipping Depot', 'QuickShip Logistics, LLC', 'firm3', 'justice3', 162, 'room-depot'],
  tailor:          ['leisure', 'Tailor', 'Suits, ties, bow ties & wardrobe', 'tudor0', 'firm0', 162, 'room-tailor'],
  barbershop:      ['leisure', 'Barber Shop', 'A cut with Flo', 'tudor3', 'firm0', 162, 'barber'],
};

export function travelImage(id) {
  const [, , , left, right, , hero] = CAMPUS[id];
  if (hero) return { file: hero, position: 'center', size: 'cover' };
  const plate = ['datacenter', 'linda_office', 'conference_room', 'lobby', 'apartment', 'sidebar', 'lq_lab'].includes(id) ? left : right;
  const index = Number(plate.slice(-1));
  return { file: plate.slice(0,-1), position: (index%2 ? '99% ' : '1% ') + (index>1 ? '99%' : '1%'), size: '204% 206%' };
}

export function directions(id) {
  const via={
    lq_hq:'Use the elevator in the LQ HQ lobby.',
    lq_lab:'Choose LQ Laboratory in the LQ HQ elevator.',
    lq_conference:'Choose the Conference Room in the LQ HQ elevator.',
    lq_regulatory:'Take the elevator in the LQ HQ lobby to floor 4.',
    judges_chambers:'Use the bronze side door behind the District Court jury box.',
    supreme_chambers:'Take the door to the right of the Supreme Court bench.',
    great_hall:'Climb the Supreme Court steps at the crosswalk.',
    courtroom:'Walk through the Great Hall of the Supreme Court.',
    prosecutor:'Take the right door in the DA’s lobby.',
    defender:'Take the double doors in the Public Defender’s lobby.',
    street:'Take the Tudor lift down and leave through the lobby.',
    hallway:'Leave your apartment or take the Tudor lift.',
    apartment:'Take the Tudor lift to your floor and choose your door.',
    lobby:'Take the Tudor lift to the lobby.',
    associates:'Use the side entrance in the Law Office lobby.',
    corner_office:'Take the elevator on the right of the Law Office lobby to floor 4.',
    linda_office:'Take the elevator on the right of the Law Office lobby to floor 3.',
    conference_room:'Take the elevator on the right of the Law Office lobby to floor 2.',
    depot:'Follow the Shipping Depot sign east of the Data Center.',
  };
  if(id.startsWith('widget_'))return 'Ride the Widget elevator to floor '+CAMPUS[id][1][0]+'.';
  return via[id]||'Follow the '+CAMPUS[id][1]+' sign on the street.';
}
