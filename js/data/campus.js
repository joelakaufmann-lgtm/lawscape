// Printable names, destinations, and paired elevations for each interior.
// Each plate has four straight-on elevations ordered left-to-right, top-to-bottom.
export const DISTRICTS = {
  campus: 'Mars campus', firm: 'Hardsell & Firestone', courts: 'Courts',
  tudor: 'The Tudor', leisure: 'After hours',
};
export const CAMPUS = {
  street:          ['campus', 'The Judicial Dome', 'Dome & gardens', null, null, 0, 'avenue'],
  law_library:     ['campus', 'Law Library', 'Rules & case studies', 'archive0', 'archive1', 247, 'library'],
  lq_hq:           ['campus', 'LQ Headquarters', 'Ask LQ-AI & globe', 'social3', 'archive2', 215, 'hq'],
  datacenter:      ['campus', 'Data Center', 'Operations console', 'justice3', 'archive2', 196],
  widget:          ['campus', 'Widget, Inc.', 'Office for rent', 'widgetoffice0', 'widgetoffice1', 225, 'widget'],
  office:          ['firm', 'Law Office', 'BarMail & upgrades', 'archive3', 'firm0', 197],
  corner_office:   ['firm', 'Jim’s Office', 'Managing partner', 'archive0', 'firm1', 175],
  linda_office:    ['firm', 'Linda’s Office', 'Case assignments & zen garden', 'firm2', 'archive3', 168],
  conference_room: ['firm', 'Conference Room', 'Practice a deposition', 'firm3', 'social2', 177],
  associates:      ['firm', 'Associates’ Floor', 'Desks & billable hours', 'archive3', 'social2', 203],
  great_hall:      ['courts', 'Great Hall', 'Chief Justices', 'justice0', 'justice0', 240],
  courtroom:       ['courts', 'Supreme Court of Mars', 'Nine sleeping judges', 'justice0', 'justice1', 275],
  district_court:  ['courts', 'District Court of Mars', 'Trial courtroom', 'justice2', 'justice2', 240],
  lobby:           ['tudor', 'Tudor Lobby', 'Lift & residents', 'tudor0', 'tudor1', 162],
  hallway:         ['tudor', 'Your Floor', 'Apartment doors', 'tudor0', 'tudor1', 142],
  apartment:       ['tudor', 'Apartment', 'Rest & wardrobe', 'tudor2', 'tudor1', 170],
  sidebar:         ['leisure', 'Shannon’s', 'Darts, drinks & arcade', 'social1', 'tudor1', 195],
  steakhouse:      ['leisure', 'Mothership Cafe', 'Vegan kitchen', 'tudor1', 'social0', 183, 'mothership'],
  depot:           ['tudor', 'Shipping Depot', 'Furnish your apartment', 'justice3', 'firm3', 162, 'room-depot'],
  tailor:          ['leisure', 'Tailor', 'New suit · 100 gold', 'tudor0', 'firm0', 162, 'room-tailor'],
  barbershop:      ['leisure', 'Barber Shop', 'A cut with Flo', 'tudor3', 'firm0', 162],
};

export function travelImage(id) {
  const [, , , left, right, , hero] = CAMPUS[id];
  if (hero) return { file: hero, position: 'center', size: 'cover' };
  const plate = ['datacenter', 'linda_office', 'conference_room', 'lobby', 'apartment', 'sidebar', 'barbershop'].includes(id) ? left : right;
  const index = Number(plate.slice(-1));
  return { file: plate.slice(0,-1), position: (index%2 ? '99% ' : '1% ') + (index>1 ? '99%' : '1%'), size: '204% 206%' };
}
