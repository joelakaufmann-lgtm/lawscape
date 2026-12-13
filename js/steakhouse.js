// Both the local room and the online room schedule the same waiter. Each visit
// owns two round trips from the kitchen, one for the menu and one for the plate.
// The internal room ID stays stable for existing saves and firm connections.
export const MEAL_HEAL = 30;
export const CAFE_MENU = [
  {id:'bowl', name:'Martian harvest bowl', description:'Roasted sweet potato, quinoa, kale and tahini.'},
  {id:'tacos', name:'Red mesa tacos', description:'Black beans, avocado and tomato salsa on corn tortillas.'},
  {id:'tart', name:'Sunrise citrus tart', description:'Dome-grown oranges on an almond crust with coconut cream.'},
  {id:'juice', name:'Green juice', description:'Cold-pressed kale, cucumber, lime and pear.', cost:100},
];
export const DINING_TABLES = [
  { id: 1, seat: { x: 3, y: 6 }, table: { x: 3, y: 5 }, service: { x: 4, y: 5 } },
  { id: 2, seat: { x: 9, y: 6 }, table: { x: 9, y: 5 }, service: { x: 8, y: 5 } },
  { id: 3, seat: { x: 3, y: 9 }, table: { x: 3, y: 8 }, service: { x: 4, y: 8 } },
  { id: 4, seat: { x: 9, y: 9 }, table: { x: 9, y: 8 }, service: { x: 8, y: 8 } },
];
// Seat IDs 1–4 preserve existing reservations. Each table extends away
// from the service aisle, with a second place setting and chair.
export const DINING_SEATS = DINING_TABLES.flatMap(booth => {
  const dx = Math.sign(booth.table.x - booth.service.x);
  return [booth, { ...booth, id:booth.id+4,
    seat:{...booth.seat,x:booth.seat.x+dx},table:{...booth.table,x:booth.table.x+dx} }];
});
export const KITCHEN_PASS = { x: 6, y: 3 };
const WALK_MS = 1600;
const TABLE_PAUSE_MS = 600;
const TRIP_MS = WALK_MS * 2 + TABLE_PAUSE_MS;

export function diningStage(visit, now) {
  if (visit.finished) return 'finished';
  if (visit.delivery != null) return now >= visit.delivery + WALK_MS ? 'served' : 'ordered';
  return now >= visit.greeting + WALK_MS ? 'menu' : 'seated';
}

function nextTrip(visits, now) {
  return Math.max(now, ...visits.map((v) => (v.delivery ?? v.greeting) + TRIP_MS));
}

export function diningAction(visits, pid, tableId, action, now, meal = CAFE_MENU[0].id) {
  const visit = visits.find((entry) => entry.pid === pid);
  if (action === 'leave') return null;
  if (action === 'sit') {
    if (!DINING_SEATS.some((booth) => booth.id === tableId)) throw new Error('Choose a dining booth.');
    if (visit?.table === tableId) return visit;
    if (visit) throw new Error('Stand up before choosing another booth.');
    if (visits.some((entry) => entry.table === tableId)) throw new Error('That seat is occupied.');
    return { pid, table: tableId, greeting: nextTrip(visits, now), delivery: null, finished: false };
  }
  if (!visit || visit.table !== tableId) throw new Error('Sit down at this booth first.');
  const stage = diningStage(visit, now);
  if (action === 'order' && stage === 'menu') {
    if (!CAFE_MENU.some(item => item.id === meal)) throw new Error('Choose a dish from the cafe menu.');
    return { ...visit, meal, delivery: nextTrip(visits, now) };
  }
  if (action === 'eat' && stage === 'served') return { ...visit, finished: true };
  throw new Error('The waiter is still serving this table.');
}

export function waiterAt(visits, now) {
  for (const visit of visits) {
    const booth = DINING_SEATS.find((entry) => entry.id === visit.table);
    if (!booth) continue;
    for (const start of [visit.greeting, visit.delivery]) {
      if (start == null || now < start || now >= start + TRIP_MS) continue;
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / WALK_MS, (TRIP_MS - elapsed) / WALK_MS);
      // A right-angle aisle keeps both approaches clear of occupied furniture.
      const x = KITCHEN_PASS.x + (booth.service.x - KITCHEN_PASS.x) * Math.max(0, 2 * progress - 1);
      const y = KITCHEN_PASS.y + (booth.service.y - KITCHEN_PASS.y) * Math.min(1, 2 * progress);
      return { x, y, carryingMeal: start === visit.delivery && elapsed < WALK_MS };
    }
  }
  return { ...KITCHEN_PASS, carryingMeal: false };
}
