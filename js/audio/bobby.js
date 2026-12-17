// Bobby’s Packet Run • an instrumental shift on the QuickShip terminal.
import { instrumentKit } from './kit.js';

const bpm = 96;
const sixteenth = 15 / bpm;
const tau = Math.PI * 2;
const { sin, exp, tanh } = Math;
const instruments = instrumentKit(0x526967, sample => ({
  kick: sample(.43, (t,n) => {
    const p = tau * (53*t + 1.64*(1-exp(-61*t)));
    return .42*tanh(1.9*sin(p))*exp(-8*t) + .07*n*exp(-230*t);
  }),
  snare: sample(.23, (t,n,h) => {
    const skin = .16*sin(tau*(179*t + .35*(1-exp(-75*t))));
    return skin*exp(-39*t) + (.21*n - .14*h)*exp(-20*t);
  }),
  hat: sample(.16, (t,n,h) => (.12*h + .026*sin(tau*4540*t))*exp(-37*t)),
  // Two resonances for the switch and a softer click on key-up.
  key: sample(.13, (t,n) => {
    const hit = (s) => exp(-91*s)*(.18*n + .14*sin(tau*514*s) + .1*sin(tau*1474*s));
    return t < .065 ? hit(t) : .48*hit(t-.065);
  }),
  // A low, slightly driven rover motor (D2) under the keyboard.
  bass: sample(.48, t => {
    const p = tau*73.416*t + .09*sin(tau*5*t);
    return .21*Math.min(1, t*120)*exp(-5.8*t)*tanh(1.3*sin(p) + .5*sin(2*p) + .2*sin(3*p));
  }),
  // An electric piano with a slow tape wobble. Strum the four notes.
  piano: sample(1.72, t => {
    const p = tau*146.832*t + .21*sin(tau*1.4*t);
    const tine = sin(p + .65*exp(-13*t)*sin(3*p)) + .43*sin(1.004*p);
    return .065*Math.min(1,t*94)*exp(-2.3*t)*tine;
  }),
  // A soft, stepped four-bit signal answers the piano (D4).
  bit: sample(.64, t => {
    const p = tau*293.665*t;
    const wave = Math.round(7*sin(p))/7;
    return .093*Math.min(1,t*155)*exp(-6*t)*(wave + .22*sin(2*p) + .11*sin(3*p));
  }),
}));

// Dm9, Bbmaj9, Fmaj9, C6/9. Intervals in semitones above each sample's D.
const route = [
  {root:0, keys:[3,7,10,14]},
  {root:-4, keys:[0,3,7,10]},
  {root:-9, keys:[2,5,7,10]},
  {root:-2, keys:[2,5,7,12]},
];
const signal = [
  [[2,7], [5,10], [8,14], [14,12]],
  [[1,10], [4,7], [10,3]],
  [[2,7], [6,12], [9,10], [12,7]],
  [[3,5], [7,2], [10,0]],
].map(notes => new Map(notes));
const typing = [[3,6,7,11], [2,3,9,14,15], [1,7,9,10], [3,5,6,11,14]];

function sequencer(ctx, output, echo) {
  const hit = instruments(ctx, output, echo);
  return (step, start) => {
    const bar = Math.floor(step/8) % 32;
    const turn = bar % 4;
    const { root, keys } = route[turn];
    const parked = bar >= 16 && bar < 20;
    const rolling = (bar >= 8 && bar < 16) || (bar >= 20 && bar < 28);
    for (let sub = 0; sub < 2; sub++) {
      const slot = step % 8 * 2 + sub;
      const at = start + sub*sixteenth*1.13;
      const coast = bar % 8 === 7 && slot >= 12;
      if (!parked && !coast) {
        if (slot === 0 || slot === 8 || (rolling ? slot === 4 || slot === 12 : slot === 7)) {
          hit('kick', at, slot === 7 ? .53 : .93);
        }
        if (slot === 4 || slot === 12) hit('snare', at+.016, .87);
        if (slot === 2 || slot === 6 || slot === 10 || slot === 14) hit('hat', at, slot === 6 ? .58 : .87);
        if (slot === 1 || slot === 6 || slot === 9 || slot === 14) {
          const lift = slot === 14 ? (turn === 3 ? 2 : 7) : 0;
          hit('bass', at, slot === 6 ? .72 : 1, root+lift);
        }
      }
      if (typing[turn].includes(slot)) hit('key', at, parked ? .61 : .38, (slot*5)%9-4);
      if (slot === 0 || slot === (turn%2 ? 11 : 9)) {
        keys.forEach((note,i) => hit('piano', at + i*.011, slot ? .55 : .93, note, true));
      }
      const note = signal[turn].get(slot);
      if (note !== undefined && (bar < 4 || rolling || parked || bar >= 30)) {
        hit('bit', at, parked ? .53 : .85, note, true);
        if (rolling && sub) hit('bit', at + sixteenth, .26, note+12);
      }
    }
  };
}

export const BOBBY = { bpm, sequencer, echoSeconds: 3*sixteenth };
