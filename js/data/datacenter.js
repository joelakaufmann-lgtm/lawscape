// The Juris Data Center tour and the park signs on Juris Avenue. Each label is
// `{ short, title, text: [paragraphs] }`; zones.js maps them into readable
// props. Simplified notes for a game, not an engineering manual.

export const DC_FOOTER = 'Juris Data Center tour · how the machines behind an AI judge work. Simplified notes, not an engineering manual.';

// What the plaques, racks and the console explain. Keys are referenced by
// zones.js; `short` is what the little brass plate shows.
export const DC_LABELS = {
  welcome: { short: 'WELCOME', title: 'Juris Data Center', text: [
    'A data center is a building for computers, and for the power and cooling they need. This one is the fictional home of Justice Holmes, the firm’s AI judge.',
    'The judge is a frontier language model reached over the network; the model itself is not stored in this room. This hall shows what the buildings that serve such models look like: racks of GPUs, cold air rising through the floor, fibre on the wall, batteries by the door.',
  ] },
  gpu: { short: 'GPU RACK', title: 'A GPU Rack', text: [
    'A rack is a steel cabinet nineteen inches wide and about two metres tall. An AI server fills a few of its slots and packs eight GPUs, graphics processors that do thousands of simple multiplications at once, which is what a neural network is made of.',
    'One rack like this can draw 30 to 100 kilowatts, ten times what a rack of ordinary servers draws. Those are the orange activity lights; green means the server is healthy, blue means it is talking to the network.',
  ] },
  gpupod: { short: 'GPU POD', title: 'The GPU Pod', text: [
    'Racks are grouped into pods and wired together so a model too large for one GPU can be split across many. Each GPU holds a slice of the model and they trade partial results many times a second.',
    'To the software, the pod answers as one very large machine. When a pod is busy, a question waits in a queue for the next free slice of it.',
  ] },
  storage: { short: 'STORAGE', title: 'Storage Racks', text: [
    'Model weights, the numbers a model learned, run from hundreds of gigabytes to terabytes. They live here on flash drives with the logs and the data the operators keep.',
    'When a model is put into service its weights are copied from these drives into GPU memory, which is faster but far smaller. That copy is why a cold start takes minutes and a warm answer takes seconds.',
  ] },
  network: { short: 'NETWORK', title: 'The Network Racks', text: [
    'The switches here are the fast lane: GPUs exchange partial results over links of 400 to 800 gigabits per second, optical between rows, so the amber port lights never rest.',
    'The yellow fibre on the wall is the road to the world. A question typed to the judge arrives through it, and the ruling leaves the same way.',
  ] },
  coldaisle: { short: 'COLD AISLE', title: 'The Cold Aisle', text: [
    'You are standing on the perforated floor of a cold aisle. Chilled air is pushed under the raised floor and rises through these tiles in front of the racks; the servers’ fans pull it through and blow it out the back.',
    'Doors or curtains at the aisle ends keep the cold and hot air from mixing. Mixing is the enemy: every degree of warm air that leaks round the front has to be cooled again.',
  ] },
  hotaisle: { short: 'HOT AISLE', title: 'The Hot Aisle', text: [
    'The back of the racks faces a hot aisle, where the exhaust runs 35 to 45 °C. The warm air returns to the cooling units along the walls and comes back under the floor cold.',
    'Technicians work from the cold side when they can. Nobody lingers in a hot aisle by choice.',
  ] },
  crac: { short: 'CRAC', title: 'CRAC: Computer Room Air Conditioner', text: [
    'The grey cabinets along the walls are computer room air conditioners. They draw the hot return air across coils of chilled water and push it back under the raised floor at about 18 °C.',
    'Modern AI halls add liquid cooling: cold plates bolted straight onto the chips, because air cannot carry away the heat of a hundred-kilowatt rack fast enough.',
  ] },
  pdu: { short: 'PDU', title: 'PDU: Power Distribution Unit', text: [
    'A power distribution unit takes the protected feed from the batteries and splits it to each rack, metering the current as it goes. The readout shows what the row is drawing right now.',
    'Every rack has an A feed and a B feed from different PDUs, so a failed breaker on one side takes nothing down.',
  ] },
  ups: { short: 'UPS', title: 'UPS: Uninterruptible Power Supply', text: [
    'The battery cabinets carry the whole room for seconds to minutes while the diesel generators outside start and take the load.',
    'Without them a blink on the grid would reboot every server at once. The top bar blinking means the batteries are charged and watching.',
  ] },
  fibre: { short: 'FIBRE', title: 'Fibre and Copper', text: [
    'The yellow bundles on the tray are glass fibres carrying pulses of light, the only cable fast enough over any distance. The blue bundles are copper for short links, and the heavy cables below them carry power.',
    'Fibre carries the questions in and the answers out; copper carries the power; the pipes carry the heat away. Everything else in the building is bookkeeping.',
  ] },
  water: { short: 'WATER LOOP', title: 'The Water Loop', text: [
    'Two pipes run the length of the wall. Supply water arrives at 15 to 20 °C, picks up heat from the cooling coils and returns a few degrees warmer to the chillers and the fans on the roof.',
    'Some sites use rivers, seawater or deep lake water instead of chillers. In LawScape the loop runs under the avenue to Holmes Lake, which is why the park has a lake.',
  ] },
  inference: { short: 'INFERENCE', title: 'Training and Inference', text: [
    'Training teaches a model from data: weeks of work across thousands of GPUs, done once. Inference is answering a single question with the finished model, in milliseconds to seconds on a handful of GPUs, done millions of times.',
    'Justice Holmes is inference. Every ruling the judge hands down is a few seconds of a room like this one.',
  ] },
  holmes: { short: 'THE JUDGE', title: 'Where the Judge Lives', text: [
    'Justice Holmes runs on a frontier language model chosen by the firm’s operator and reached over the network. The model’s weights are not in this room; what is here is everything such a model needs: GPUs, power, cooling and fibre.',
    'A judge made of software still has an address, a power bill and a cooling loop. That is the point of the tour.',
  ] },
  console: { short: 'CONSOLE', title: 'The Operations Console', text: [
    'What the operators watch: requests per second, the slowest one per cent of answers, how busy each GPU is, and the temperature of the air at the rack inlets.',
    'Distance matters too. Light in fibre covers about a hundred miles in a millisecond, so a question from across the country spends part of its time simply travelling.',
  ] },
  redundancy: { short: 'N+1', title: 'N+1: One More of Everything', text: [
    'Cooling units, power feeds and network paths all come with one more than the room needs, so any single one can fail or be serviced while the room keeps running.',
    'The usual promise is 99.99 % uptime: fifty-two minutes of downtime in a year. Maintenance happens with the room live, which is why the technician never hurries.',
  ] },
  fire: { short: 'FIRE', title: 'Fire Suppression', text: [
    'No water sprinklers hang over the servers. The red tanks hold a clean agent, a gas that floods the room and starves a fire of oxygen without soaking the machines.',
    'Very early warning detectors sniff the air for the first particles of smoke, which is also why there is no food past the vestibule.',
  ] },
};

// W.A.T.T., the robot facilities technician.
export const DC_TECH_LINES = [
  'Ninety-nine point nine nine. The last nine is the expensive one.',
  'Cold aisle in front, hot aisle behind. Do not stand in the hot aisle to warm up; I log that.',
  'Fibre carries the questions in, copper carries the power, water carries the heat out. Everything else is bookkeeping.',
  'Justice Holmes does not live in rack GPU-A3. The judge is a model served from a building like this one; this room shows you what that means.',
  'No food past the vestibule. Crumbs are particulate contamination. So, frankly, is counsel.',
  'Every rack here draws what a dozen homes draw. The lake across the avenue takes the heat.',
];

// Signs in the park across the avenue.
export const STREET_SIGNS = {
  // (the park's own sign is gone; the lake keeps its plaque)
  lake: { short: 'THE LAKE', title: 'Holmes Lake', text: [
    'A cooling pond. The Juris Data Center across the avenue returns its heat to this lake through a water loop under the street, and the lake sheds it to the air.',
    'Real data centers do the same with cooling towers, rivers, seawater or deep lake water: downtown Toronto has cooled office towers with water drawn from the bottom of Lake Ontario since 2004.',
  ] },
};
