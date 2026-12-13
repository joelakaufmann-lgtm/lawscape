import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ARGUMENT_DOCKET, arguedOn, argumentRequest, findArguments } from '../js/data/argument-requests.js';
import { PROJECT_ISSUES_URL } from '../js/data/feedback.js';

test('the 2026 Term request list mirrors all three sittings and both roadmap links per case',async()=>{
  const plan=await readFile(new URL('../planning/mars/oral-arguments-2026.md',import.meta.url),'utf8');
  const hearings=plan.split('\n').filter(line=>line.includes('[Audio]('));
  assert.equal(hearings.length,ARGUMENT_DOCKET.length);
  const sessions=['2026-10-05','2026-11-02','2026-11-30','2026-12-10'];
  assert.deepEqual(sessions.slice(1).map((end,i)=>ARGUMENT_DOCKET.filter(r=>r.date>=sessions[i]&&r.date<end).length),[6,7,8]);
  const keys=new Set();
  for(const entry of ARGUMENT_DOCKET) {
    const {date,docket,title,audio,transcript}=entry;
    const key=date+'/'+docket;
    assert.ok(!keys.has(key));keys.add(key);
    const url='https://www.supremecourt.gov/oral_arguments/';
    assert.equal(audio,url+'audio/2026/'+docket);
    assert.ok(transcript.startsWith(url+'argument_transcripts/2026/'+docket+'_') && transcript.endsWith('.pdf'));
    const row=arguedOn(date).replace(', 2026','')+' | '+docket+' | '+title+' | [Audio]('+audio+') · [PDF]('+transcript+')';
    assert.equal(hearings.filter(line=>line.includes(row)).length,1,key);
    assert.ok(findArguments(docket).includes(entry));
    assert.ok(findArguments(title).includes(entry));
  }
  assert.equal(keys.size,21);
});

test('case lookup supports date, partial caption, punctuation and docket numbers',()=>{
  const dockets=query=>findArguments(query).map(h=>h.docket);
  assert.deepEqual(dockets('  '),ARGUMENT_DOCKET.map(h=>h.docket));
  assert.deepEqual(dockets(' DECEMBER 9 '),['26-426','25-965']);
  assert.deepEqual(dockets('25–170'),['25-170']);
  assert.deepEqual(dockets('no. 25-5930'),['25-5930']);
  assert.deepEqual(dockets("attorney's office"),['25-352']);
  assert.deepEqual(dockets('fErGuSon ethical'),['25-840']);
  assert.deepEqual(dockets('missing-case'),[]);
});

test('a reviewed issue draft identifies the right recording and leaves player information out',()=>{
  for(const entry of ARGUMENT_DOCKET) {
    const draft=argumentRequest({...entry,pid:'private-id',zone:'great_hall',runId:'secret'});
    const link=new URL(draft.issue);
    assert.equal(link.origin+link.pathname,PROJECT_ISSUES_URL+'/new');
    assert.deepEqual([...link.searchParams.keys()],['title','body']);
    assert.equal(link.searchParams.get('title'),draft.subject);
    assert.equal(link.searchParams.get('body'),draft.body);
    for(const s of [entry.title,entry.docket,entry.audio,entry.transcript,arguedOn(entry.date)])assert.ok(draft.body.includes(s));
    assert.doesNotMatch(draft.issue,/private-id|great_hall|secret/);
    assert.ok(new URL(draft.search).searchParams.get('q').includes(entry.docket));
  }
});

test('another term can be requested without inventing sources or adding query parameters',()=>{
  const title='Example & Sons v. Doe #2? &labels=bad';
  const {issue,body}=argumentRequest({title,docket:'No. 24-123'});
  const params=new URL(issue).searchParams;
  assert.equal(params.get('title'),'[Oral argument] '+title+' · No. 24-123');
  assert.equal(params.has('labels'),false);
  assert.doesNotMatch(body,/supremecourt.gov|Argued/);
  assert.ok(argumentRequest({title:'Roe v. Doe'}).body.includes('Roe v. Doe'));
  assert.throws(()=>argumentRequest({title:'   '}),/case name/);
  assert.throws(()=>argumentRequest({title:'x'.repeat(151)}),/case name/);
  assert.throws(()=>argumentRequest({title,docket:'https://example.com'}),/docket/);
});
