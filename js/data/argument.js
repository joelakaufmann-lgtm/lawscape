// Learning Resources (24-1287) and V.O.S. Selections (25-250), November 5, 2025.
// Phrases follow printed pages 4–191 of 24-1287_2260.pdf, including false starts.
// Timings are aligned to the recording. Speakers and text come from the record.
import { ARGUMENT_RECORD } from './argument-record.js';
import { RECORDING_SECONDS } from './gallery.js';

export const ARGUMENT_SECONDS = RECORDING_SECONDS;
export const ARGUMENT_SPEAKERS = {
  roberts: 'Chief Justice Roberts', thomas: 'Justice Thomas',
  alito: 'Justice Alito', sotomayor: 'Justice Sotomayor', kagan: 'Justice Kagan',
  gorsuch: 'Justice Gorsuch', kavanaugh: 'Justice Kavanaugh',
  barrett: 'Justice Barrett', jackson: 'Justice Jackson',
  sauer: 'D. John Sauer', katyal: 'Neal K. Katyal', gutman: 'Benjamin N. Gutman',
  room: 'Courtroom',
};

// Start on the Chief Justice's handoff. These are changes of counsel, not
// speaker changes. A question or interruption never clears the lectern.
export const ARGUMENT_CHAPTERS = [
  {start:0,       counsel:'sauer',  label:'Federal parties', ready:12.32},
  {start:4512.10, counsel:'katyal', label:'Private parties', ready:4520.98},
  {start:7904.18, counsel:'gutman', label:'State parties',   ready:7914.60},
  {start:9297.10, counsel:'sauer',  label:'Rebuttal',        ready:9301.24},
];
export const SUBMISSION_START = 9540.76;

export const ARGUMENT_CUES = ARGUMENT_RECORD.map(([start,end,speaker,source,text,turn]) =>
  ({start,end,speaker,source,text,turn}));

export function argumentCueAt(seconds) {
  let lo=0, hi=ARGUMENT_CUES.length;
  while(lo<hi) {
    const mid=(lo+hi)>>>1;
    if(ARGUMENT_CUES[mid].start<=seconds)lo=mid+1;
    else hi=mid;
  }
  const cue=ARGUMENT_CUES[lo-1];
  return cue && seconds<cue.end ? cue : undefined;
}

export function argumentTime(seconds) {
  const hours=Math.floor(seconds/3600), minutes=Math.floor(seconds/60)%60;
  const pad=n=>String(n).padStart(2,'0');
  return (hours?hours+':'+pad(minutes):String(minutes))+':'+pad(Math.floor(seconds%60));
}
