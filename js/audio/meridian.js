// Signal Meridian • original G minor techno for Ray's Regulatory Room.
// Make a small kit on the first visit. The audio clock plays the hits, so
// panning a map or waiting on a search doesn't drive the rhythm.
import { instrumentKit } from './kit.js';

const bpm = 132;
const sixteenth = 15 / bpm;
const tau = Math.PI * 2;
const { sin, exp, tanh } = Math;
const instruments = instrumentKit(0x436f7572, sample => {
  return {
    // Pitch falls to G1. The clipped transient remains audible on a phone.
    kick: sample(.36, (t,n) => {
      const phase = tau * (49*t + 2.3*(1-exp(-58*t)) + .35*(1-exp(-700*t)));
      return .47*tanh(2.8*exp(-9*t)*sin(phase))*exp(-5*t) + .14*n*exp(-380*t);
    }),
    clap: sample(.22, (t,n,h) => {
      const bursts = t < .03 ? exp(-200*(t % .01)) : .72*exp(-23*(t-.03));
      return bursts*(.24*n + .08*h + .11*sin(tau*182*t)*exp(-22*t));
    }),
    hat: sample(.2, (t,n,h) => exp(-23*t)*(.19*h + .035*sin(tau*6227*t)*sin(tau*1129*t))),
    tick: sample(.052, (t,n,h) => .16*h*exp(-89*t)),
    rim: sample(.12, (t,n) => .11*exp(-46*t)*(sin(tau*563*t) + .6*sin(tau*811*t) + .7*n)),
    bass: sample(.14, t => {
      const p = tau*49*t;
      return .28*Math.min(1, t*330)*exp(-11*t)*tanh(1.6*sin(p) + .8*sin(2*p) + .6*exp(-21*t)*sin(4*p));
    }),
    // A short FM pluck with a glassy attack and soft tail, tuned to G4.
    ping: sample(.48, t => {
      const p = tau*392*t;
      return .115*exp(-11*t)*(sin(p+1.7*exp(-36*t)*sin(2*p)) + .32*sin(1.006*p));
    }),
    chord: sample(.36, t => {
      const p = tau*196*t;
      return .056*exp(-13*t)*(sin(p) + .64*sin(p*1.008) + .48*sin(2*p) + .3*sin(3*p));
    }),
  };
});

// Each pair of bars moves from G minor through E-flat and F, then home.
const harmony = [
  [0, 3, 7, 10], [0, 3, 7, 14], [-4, 0, 3, 7], [-2, 2, 5, 12],
];
const hook = [
  [1, 0], [3, 7], [6, 10], [9, 7], [14, 3],
  [16, 0], [19, 7], [22, 12], [26, 10], [29, 5],
];
const melody = new Map(hook);

function kickActive(bar,slot){
  return !(bar>=16 && bar<20) && !(bar%8===7 && slot>=12);
}

// Position is measured in eighth notes. Use the same breaks and release
// as the kick so the speaker cones settle during the quieter bars.
export function meridianPulse(position){
  if(position<0)return 0;
  const bar=Math.floor(position/8)%32;
  if(!kickActive(bar,Math.floor(position%8)*2))return 0;
  return Math.exp(-9*(position%2)*30/bpm);
}

function sequencer(ctx, output, echo) {
  const hit = instruments(ctx, output, echo);
  return (step, start) => {
    const bar = Math.floor(step/8) % 32;
    const chord = harmony[Math.floor(bar/2) % harmony.length];
    const breakdown = bar >= 16 && bar < 20;
    const lift = bar >= 20 && bar < 28;
    // Swing only the ghost sixteenths. The kick and open hats stay straight.
    for (let sub = 0; sub < 2; sub++) {
      const at = start + sub*sixteenth*1.065;
      const slot = step % 8 * 2 + sub;
      const beat = slot % 4;
      const turnaround = bar % 8 === 7 && slot >= 12;
      if (kickActive(bar,slot)) {
        if (beat === 0) hit('kick', at);
        if (beat === 2) {
          hit('bass', at, 1, chord[0]);
          hit('hat', at, .74);
        }
        if (beat === 3 && slot !== 7) hit('bass', at, .58, chord[0] + (slot === 11 ? 12 : 0));
        if (beat === 1 && bar >= 4) hit('bass', at, .45, chord[0]);
        if (slot === 4 || slot === 12) hit('clap', at, .8);
      }
      if (sub && (!breakdown || bar >= 18)) hit('tick', at, beat === 1 ? .37 : .6);
      if (slot === 7 || (slot === 13 && bar % 2)) hit('rim', at, .54, 0, true);
      if (slot === 3 || (slot === 10 && bar % 2) || (breakdown && slot === 0)) {
        for (const interval of chord) hit('chord', at, breakdown ? .96 : .66, interval, true);
      }
      const note = melody.get(16*(bar % 2)+slot);
      if (note !== undefined && (bar % 8 < 6 || lift)) {
        hit('ping', at, lift ? .95 : .74, note, true);
        if (lift && sub) hit('ping', at + sixteenth, .34, note+12);
      }
      if (turnaround || (bar === 19 && slot >= 8)) hit('clap', at, .08 + (slot-8)*.07, slot-10);
    }
  };
}

export const MERIDIAN = { bpm, sequencer, echoSeconds: 3*sixteenth };
