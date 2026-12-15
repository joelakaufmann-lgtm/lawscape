// Optional refresh only. Builds and deployments use the checked-in bank and
// never contact GitHub or ship the research repository to the browser.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { US_BENCH } from '../js/data/court.js';
import { JUSTICE_SOURCES } from '../js/data/justice-sources.js';

const revision = '50a94d006caa8217a0ed4696da6654c2945d0efa';
const root = resolve(process.argv.slice(2).find(arg => !arg.startsWith('--')) || resolve(import.meta.dirname, '../../ask-supreme-court'));
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' });
assert.equal(run('git', 'rev-parse', 'HEAD').trim(), revision);
const { seats } = JSON.parse(run('python3', '-B', 'skills/ask-supreme-court/scripts/resolve_bench.py', '--current'));
const {people}=JSON.parse(run('git','show',revision+':skills/ask-supreme-court/references/registry.json'));
const methods = {};
// Compile the actual skill's method and analytical checklist. The game supplies
// its own simulated dialogue format in place of the return-to-counsel memo.
function compileSkill(id, local=false) {
  const name=people[id].skill;
  const read=path=>local ? readFileSync(new URL('../content/justices/'+name+'/'+path,import.meta.url),'utf8')
    : run('git','show',revision+':skills/'+name+'/'+path);
  const skill=read('SKILL.md');
  assert(skill.includes('name: '+name+'\n') && skill.includes(id));
  const question=skill.match(/^\*\*.+$/m)?.[0];
  const reasoning=skill.split(/## (?:Reasoning and writing in the sample|What the writings support)\n/)[1]?.split('## Return to counsel')[0].trim();
  const observations=local?'':read('references/judicial-profile.md').split('\n\n').find(section=>section.startsWith('| '));
  assert(question && reasoning && (local||observations),name);
  methods[id]={name,origin:local?'LawScape':'ask-supreme-court',instructions:[question,reasoning,observations].filter(Boolean).join('\n\n')};
}

// PDF page (including the syllabus) and a continuous passage selected from
// that author's own writing. The nine starter opinions use the shared bank.
const passages = {
  'scj-109': {
    dobbs: [135, 'I would take a more measured course.'],
    polselli: [8, 'The notice exception does not contain such a limitation.'],
    thompson: [8, 'some misleading statements are also true'],
    ajt: [12, 'the same standards that apply in other disability discrimination contexts'],
  },
  'scj-106': {
    strieff: [11, 'there is no indication that this unlawful stop was part of any systemic or recurrent police misconduct.'],
    chiafalo: [30, 'the Constitution simply says nothing about the States’ power in this regard.'],
    tanzin: [11, 'to obtain money damages against federal officials in their individual capacities.'],
    transunion: [38, 'injury in law to a private right was enough to create a case or controversy.'],
    ames: [25, 'applying the straightforward text of Rule 56.'],
  },
  'scj-110': {
    sackett: [29, 'temporary interruptions in surface connection may sometimes occur'],
    texas23: [41, 'Texas has standing.'],
    groff: [23, "substantial in the overall context of an employer's business."],
    muldrow: [19, 'I see little if any substantive difference between the terminology the Court approves and the terminology it doesn’t like.'],
    thompson: [13, 'literally true in isolation but false in context.'],
  },
  'scj-111': {
    strieff: [23, 'unlawful police stops corrode all our civil liberties'],
    hughes: [8, 'required to conduct their own independent evaluation'],
    macquarie: [11, 'Pure omissions are not actionable under Rule 10b–5(b).'],
    smith: [8, '§3 of the FAA compels the court to stay the proceeding.'],
    ajt: [26, "it is not the Judiciary's prerogative to override Congress's policy judgments."],
  },
  'scj-112': {
    strieff: [27, 'predictable effects (e. g., X leads naturally to Y leads naturally to Z) are its very links.'],
    chiafalo: [12, 'absent some other constitutional constraint.'],
    morgan: [10, 'prejudice is not a condition'],
    sackett: [61, 'one thing is adjacent to another not only when it is touching, but also when it is nearby.'],
    moody: [19, 'the full range of activities the laws cover'],
  },
  'scj-113': {
    bostock: [9, 'a but-for test directs us to change one thing at a time and see if the outcome changes.'],
    mcgirt: [4, 'Because Congress has not said otherwise, we hold the government to its word.'],
    alston: [38, 'It leaves the NCAA free to reduce its athletic awards.'],
    lac: [22, 'But plausible is not the standard our tribal immunity jurisprudence demands.'],
    texas23: [18, 'The problem here is redressability.'],
  },
  'scj-114': {
    flowers: [33, 'But we must examine the whole picture.'],
    alston: [41, 'remaining compensation rules also raise serious questions under the antitrust laws.'],
    transunion: [31, 'No concrete harm, no standing.'],
    sackett: [70, 'even if separated by a fence or an alley.'],
    texas23: [18, 'standing decision today is narrow'],
  },
  'scj-115': {
    vanburen: [18, 'one either can or cannot access a computer system'],
    haaland: [39, 'state courts apply the placement preferences'],
    texas23: [39, 'I am skeptical that these reasons are rooted in Article III standing doctrine.'],
    fischer: [34, 'a list of examples followed immediately by a residual clause.'],
    trump: [62, 'whether the statute applies and then whether its application to the particular facts is constitutional'],
  },
  'scj-116': {
    polselli: [16, "it might not be reasonable to conclude that providing notice would frustrate the IRS's tax-collection goal."],
    lora: [4, 'can run either concurrently with or consecutively to another sentence.'],
    mcelrath: [12, 'The Clause therefore bars retrial of McElrath on that charge.'],
    fischer: [28, 'the availability or integrity of things used during the January 6 proceeding'],
    thompson: [15, 'the jury was properly instructed'],
    ames: [9, 'Congress left no room for courts to impose special requirements'],
  },
};

// For Moody and Cunningham the local U.S. Reports PDFs and the linked slip
// opinions use different pagination. These are the first slip pages by author.
const slips = {
  'scj-115': ['23pdf/22-277_d18f', 38],
  'scj-111': ['24pdf/23-1007_h3ci', 4],
  'scj-110': ['24pdf/23-1007_h3ci', 19],
};
const records = {};
const roles = { Court: 'Opinion of the Court', dissent: 'Dissent', concurrence: 'Concurrence',
  'concurrence in judgment': 'Concurrence in the judgment', 'concurrence in part': 'Concurrence in part' };
for (const seat of seats) {
  const id = seat.justice_id;
  assert.equal(seat.analysis.profile,people[id].skill);
  compileSkill(id);
  const starter = JUSTICE_SOURCES[id];
  assert.equal(US_BENCH.find(j => j.justiceId === id).name, seat.name);
  const out = records[id] = [];
  for (const w of seat.analysis.eligible_sources) {
    const file = 'research/sources/' + w.id + '.pdf';
    assert.equal(createHash('sha256').update(readFileSync(resolve(root, file))).digest('hex'), w.sha256);
    const record = { id: w.id, title: w.title, role: roles[w.role], date: w.date, dockets: w.dockets, scope: w.scope, topics: w.topics };
    assert(record.role);
    const [from, to] = w.pages.match(/\d+/g).map(Number);
    const [link, start] = w.link.split('#page=');
    function checkQuote(page, quote) {
      const printed = from + page - Number(start);
      assert(printed >= from && printed <= to);
      const text = run('pdftotext', '-layout', '-f', String(page), '-l', String(page), file, '-')
        .replace(/- *\n *(?=[a-z])/g, '').replace(/§\s+(?=\d)/g, '§').replace(/\s+/g, ' ');
      assert(quote.trim() && text.includes(quote), id + ' / ' + w.id + ' wrong quotation or page');
      return printed;
    }
    if (w.id === starter.source) {
      assert.equal(record.role, starter.credit);
      const [alternate, first] = slips[id] ?? [null, Number(start)];
      assert.equal(starter.url, alternate ? 'https://www.supremecourt.gov/opinions/' + alternate + '.pdf' : link);
      assert.equal(starter.docket, (w.dockets.length > 1 ? 'Nos. ' : 'No. ') + w.dockets.join(' & '));
      for (const p of Object.values(starter.passages)) {
        const offset = p.page - first;
        assert.equal(p.pin.replace(/ n\. \d+$/, ''), 'slip p. ' + (offset + 1));
        checkQuote(Number(start) + offset, p.quote);
      }
      out.push(record);
      continue;
    }
    const [page, quote] = passages[id][w.id];
    const printed = checkQuote(page, quote);
    assert.match(link, /^https:\/\/www\.(supremecourt|govinfo)\.gov\/.+\.pdf$/);
    const pin = (w.pages.includes('slip') ? 'slip p. ' : 'p. ') + printed;
    out.push({ ...record, quote, pin, url: link + '#page=' + page });
  }
  assert.equal(out.length, Object.keys(passages[id]).length + 1);
}
assert.equal(Object.values(records).flat().length, 54);
const history=JSON.parse(readFileSync(new URL('../content/justices/writings.json',import.meta.url),'utf8'));
const reports=process.argv.find(arg=>arg.startsWith('--reports='))?.slice(10);
for(const [id,items] of Object.entries(history)){
  compileSkill(id,true);
  const guide=JUSTICE_SOURCES[id];
  assert.equal(people[id].full_name.split(' ').at(-1),guide.surname);
  records[id]=items.map(({report,page,sha256,quote,...writing})=>{
    const [volume,first]=report.split('-');
    const link='https://www.govinfo.gov/content/pkg/USREPORTS-'+volume+'/pdf/USREPORTS-'+report+'.pdf';
    const pin=volume+' U.S. '+(Number(first)+page-1);
    const starter=writing.id===guide.source;
    if(starter){
      assert.equal(guide.url,link);
      assert.equal(guide.credit,writing.role);
      assert.equal(guide.caption,writing.title);
      for(const p of Object.values(guide.passages)){
        assert.equal(p.pin,pin);
        assert.equal(p.page,page);
      }
    }
    if(reports){
      const file=resolve(reports,writing.id+'.pdf');
      assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),sha256);
      const text=run('pdftotext','-layout','-f',String(page),'-l',String(page),file,'-')
        .normalize('NFKC').replace(/[-\u00ad] *\n *(?=[a-z])/g,'').replace(/\s+/g,' ');
      for(const line of starter?Object.values(guide.passages).map(p=>p.quote):[quote])assert(text.includes(line),writing.id+' / '+line);
    }
    return starter?writing:{...writing,quote,pin,url:link+'#page='+page};
  });
}
const count=Object.values(records).flat().length;
const code = '// Generated from ask-supreme-court @ ' + revision + ' and content/justices by scripts/build-justice-sources.mjs'
  + '\nexport const WRITINGS = ' + JSON.stringify(records, null, 2) + ';\n'
  + 'export const JUSTICE_SKILLS = ' + JSON.stringify(methods, null, 2) + ';\n';
const output = new URL('../server/justice-bank.mjs', import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(output, 'utf8'), code);
else writeFileSync(output, code);
console.log(count + ' authored writings across ' + Object.keys(methods).length + ' skills.'+
  (reports?' Historical PDF hashes and quotations checked.':' Pass --reports=DIR to recheck historical PDFs.'));
