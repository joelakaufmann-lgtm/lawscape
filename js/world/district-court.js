// Screen-left and screen-right are the spectator's left and right while
// facing the bench. The back (north) wall is grid row zero.

import { correspondent } from './east.js';
export const GALLERY_ROWS = [
  ['Media', 'Victims', 'US Attorney’s Office', 'Family'],
  ['Media', 'Victims', 'Defense', 'Public'],
  ['Media', 'Victims', 'Agents', 'Public'],
  ['Media', null, null, 'Public'],
];

function fixture(type, x, y, title, text) {
  return { type, x, y, title, text, interact: { label: title, action: 'read_plaque' } };
}

const staff = [
  { id: 'district_clerk', name: 'Tim Tungsten · District Clerk', x: 12, y: 3, robot: true,
    look: { robotCrew: 'tim', suit: '#284463', shirt: '#fff4dd', tie: '#a93247', pocketSquare: '#efb55b' },
    note: 'I’m Tim Tungsten, the district clerk. My desk is below the judge. Counsel sit at the two tables across the well.' },
  { id: 'district_reporter', name: 'Copperfield · Robot Court Reporter', x: 16, y: 3, robot: true,
    look: { robotReporter: true, copperfield: true },
    note: 'Twelve fingers, twelve keys. Give me one speaker at a time and I’ll keep every word on the record. Select a judge at the bench to start.' },
];

export const DISTRICT_COURT = {
  id: 'district_court', name: 'District Court of Mars', w: 25, h: 22,
  walls: 'wood', spawn: { x: 12, y: 20 },
  tile(x, y) {
    if (y < 12) return 'w';
    return x >= 11 && x <= 13 ? 'r' : 'w';
  },
  props: [
    {type:'bronzedoors',x:3,y:0,interact:{action:'chambers',label:'Judge’s Chambers',standAt:{x:3,y:1}}},
    { type: 'districtbench', x: 10, y: 1, interact: { label: 'Select judge', action: 'district_judge', standAt: { x: 10, y: 3 } } },
    ...staff.map(({ x, y }) => ({ type: 'clientchair', x, y, facing: 's' })),
    { ...fixture('clerkcounter', 11, 4, 'Tim Tungsten · District Clerk', 'Tim Tungsten, the district clerk robot, calls the docket below the raised bench.'), screen: 'n' },
    fixture('reporterdesk', 16, 4, 'Court reporter', 'The robot court reporter’s desk faces the well, to the right of the clerk. Its stenotype travels with it, so the desk carries only paper.'),
    ...[3, 5, 7, 9].flatMap(y => (y===9?[2,4]:[1,2,4]).map(x => ({
      ...fixture(y===9?'pressbench':'clientchair', x, y, y===9?'Alternate seats':'Jury box', y===9?'Two alternates hear the record and stand by.':'Nine voting seats face the witness across the well.'), facing: 'e',
    }))),
    ...Array.from({ length: 8 }, (_, index) => fixture('jurypartition', 5, 3 + index, 'Jury box', 'The low oak partition encloses the jury seats along the left wall.')),
    fixture('districtwitnessbox', 20, 5, 'Witness box', 'A single chair faces the jury from this wooden enclosure on the right side of the courtroom.'),
    fixture('counseltable', 8, 8, 'Prosecution', 'The prosecution sits at the left table facing the bench.'),
    fixture('counseltable', 15, 8, 'Defense', 'The defense sits at the right table facing the bench.'),
    ...[8, 9, 15, 16].map((x,i) => ({ type: 'clientchair', x, y: 9, facing: 'n',
      party: ['preet_bharara',null,'john_adams','moneybags'][i] })),
    ...Array.from({ length: 23 }, (_, index) => index + 1)
      .filter(x => x !== 12 && x !== 13).map(x => ({ type: 'brassrail', x, y: 12 })),
    ...GALLERY_ROWS.flatMap((labels, row) => labels.flatMap((section, col) => {
      if (!section) return [];
      const x = [3, 8, 15, 20][col];
      return { type: 'bench', x, y: 14 + row * 2, facing: 'n', section,
        interact: { label: section + ' — Gallery seating', action: 'district_gallery' } };
    })),
  ],
  npcs: [correspondent('pix',5,15),...staff.map(person => ({
    ...person, talk: 'district_staff', seated: true, facing: 1, icon: 'dot',
  }))],
  portals: [{ x: 12, y: 21, label: 'Leave District Court of Mars — The Judicial Dome', to: 'street', dest: { x: 68, y: 6 } },{x:3,y:1,label:'Judge’s Chambers',to:'judges_chambers',dest:{x:7,y:9}}],
};
