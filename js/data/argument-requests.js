import { PROJECT_ISSUES_URL } from './feedback.js';

// October Term 2026. Match the two Court indexes on docket AND date, then
// retain the Court's versioned PDF filename. This list ships no hearing media.
// See planning/mars/oral-arguments-2026.md for the source and refresh procedure.
const base = 'https://www.supremecourt.gov/oral_arguments/';
export const ARGUMENT_DOCKET = [
  ["2026-10-05","25-170","Suncor Energy (U.S.A.) Inc. v. Commissioners of Boulder County","25-170_8m58.pdf"],
  ["2026-10-05","25-735","Johnson v. United States Congress","25-735_ca7d.pdf"],
  ["2026-10-06","25-498","Anderson v. Intel Corp. Investment Policy Committee","25-498_febh.pdf"],
  ["2026-10-07","25-579","Department of Air Force v. Prutehi Guahan","25-579_e29g.pdf"],
  ["2026-10-13","25-5343","Beaird v. United States","25-5343_4g15.pdf"],
  ["2026-10-14","25-459","Salazar v. Paramount Global","25-459_i425.pdf"],
  ["2026-11-02","25-5930","Maxwell v. Dinis","25-5930_bqmd.pdf"],
  ["2026-11-02","25-352","Younge v. Fulton Judicial Circuit Dist. Attorney’s Office","25-352_i32j.pdf"],
  ["2026-11-03","25-581","St. Mary Catholic Parish v. Roy","25-581_6j36.pdf"],
  ["2026-11-04","25-1003","Guerrero v. Johnson","25-1003_c9dh.pdf"],
  ["2026-11-09","25-417","Nielsen v. Watanabe","25-417_b81g.pdf"],
  ["2026-11-09","25-159","Hoffmann v. WBI Energy Transmission, Inc.","25-159_5hdk.pdf"],
  ["2026-11-10","25-966","Department of Labor v. Sun Valley Orchards, LLC","25-966_c07d.pdf"],
  ["2026-11-30","25-183","Crowther v. Board of Regents of Univ. System of Georgia","25-183_dafi.pdf"],
  ["2026-11-30","25-842","Wassily v. Blanche, Att’y Gen.","25-842_h31i.pdf"],
  ["2026-12-01","25-246","Jouppi v. Alaska","25-246_3f14.pdf"],
  ["2026-12-02","25-238","Viramontes v. Cook County","25-238_jiek.pdf"],
  ["2026-12-07","25-840","International Partners for Ethical Care, Inc. v. Ferguson","25-840_gfbi.pdf"],
  ["2026-12-08","25-1017","Republican National Committee v. Mi Familia Vota","25-1017_cb7d.pdf"],
  ["2026-12-09","26-426","Dept. of Homeland Security v. D. V. D.","26-426_j42k.pdf"],
  ["2026-12-09","25-965","Grand v. City of University Heights","25-965_4315.pdf"],
].map(([date,docket,title,pdf])=>({
  date, docket, title,
  audio: base+'audio/2026/'+docket,
  transcript: base+'argument_transcripts/2026/'+pdf,
}));

const dateLabel = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
export function arguedOn(date) {
  return dateLabel.format(new Date(date));
}

function normalize(text) {
  return text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}

export function findArguments(query) {
  const words=normalize(query).split(' ');
  return ARGUMENT_DOCKET.filter(({docket,title,date})=>{
    const haystack=normalize(`No. ${docket} ${title} ${date} ${fullDate.format(new Date(date))}`);
    return words.every(word=>haystack.includes(word));
  });
}

// The player reviews a public issue before posting. Keep all game state out of it.
export function argumentRequest({title,docket='',date='',audio='',transcript=''}) {
  const name=title.trim().replace(/\s+/g,' ');
  const number=docket.trim().replace(/^no(?:\.\s*|\s+)/i,'');
  if(!name || name.length>150)throw new Error('Enter the case name in 150 characters or fewer.');
  if(number && !/^[\dA-Za-z][\dA-Za-z., –-]{0,37}$/.test(number))throw new Error('Check the docket number or leave it blank.');
  const caption=name+(number?' · No. '+number:'');
  const subject='[Oral argument] '+caption;
  const body=[
    'Please create a Supreme Court of Mars simulation of '+caption+'.',
    date?'Argued '+arguedOn(date)+'.':'',
    'Use the Court’s recording and synchronized transcript in both solo and multiplayer LawScape.',
    audio?'[Court audio]('+audio+')':'',
    transcript?'[Official transcript]('+transcript+')':'',
  ].filter(Boolean).join('\n\n');
  const issue=PROJECT_ISSUES_URL+'/new?'+new URLSearchParams({title:subject,body});
  const search=PROJECT_ISSUES_URL+'?'+new URLSearchParams({q:'is:issue in:title "Oral argument" "'+(number||name)+'"'});
  return {subject,body,issue,search};
}
