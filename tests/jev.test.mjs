import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reserveName,jevName} from '../server/jev.mjs';
import {nameOptions} from '../js/data/lawyer-names.js';

test('Jev can only choose a server-supplied fictional candidate',async()=>{
  const names=nameOptions(20);
  assert.equal(new Set(names).size,20);
  assert.ok(names.every(name=>name.length<=24));
  let expected;
  const chosen=await jevName('dummy',async(url,options)=>{
    const {questions}=JSON.parse(options.body);
    const {criteria}=questions.lawyer;
    assert.equal(url,'https://api.typesafe.ai/v1/systemone');
    assert.equal(options.redirect,'manual');
    assert.equal(options.headers.Authorization,'Bearer dummy');
    assert.equal(questions.lawyer.type,'choice');
    expected=criteria.candidate_2;
    return Response.json({answers:{lawyer:{type:'choice',choice:'candidate_2'}}});
  });
  assert.ok(expected);assert.equal(chosen,expected);
  for(const bad of ['__proto__','not-a-candidate'])
    assert.equal(await jevName('dummy',()=>Response.json({answers:{lawyer:{type:'choice',choice:bad}}})),null);
  assert.equal(await jevName('dummy',()=>{throw new Error('offline');}),null);
  assert.equal(await jevName('dummy',()=>Response.redirect('https://example.test/',302)),null);
  assert.equal(await jevName(''),null);
});
test('Jev quota limits rerolls independently of saved characters',()=>{
  const kv=new Map();kv.put=kv.set;
  assert.equal(reserveName(kv,1000),true);
  assert.equal(reserveName(kv,1001),false);
  for(let i=1;i<12;i++)assert.equal(reserveName(kv,1000+1500*i),true);
  assert.equal(reserveName(kv,100000),false);
  assert.equal(reserveName(kv,86400001),true);
});
