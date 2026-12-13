import test from 'node:test';
import assert from 'node:assert/strict';
import { oralArgument } from '../js/ui/oral-argument.js';
import { ZONES } from '../js/world/zones.js';

test('the information desk leads to two complete practice arguments with on-record review and retry',()=>{
  assert.equal(ZONES.great_hall.props.find(p=>p.type==='clerkcounter').interact.action,'court_information');
  let scene;
  const choose = i => scene.choices[i].fn();
  oralArgument(next=>{ scene=next; });
  assert.match(scene.text,/Rule 8/);
  choose(0);
  for(const order of [[1,0,2,1],[0,2,1,0]]){
    for(const index of order){
      const q=scene.text;
      choose(3);
      assert.match(scene.text,/Rule 8/);
      choose(0);
      assert.equal(scene.text,q);
      choose((index+1)%3);
      assert.match(scene.name,/concern/);
      choose(1);
      assert.equal(scene.text,q);
      choose(index);
      assert.match(scene.name,/Point taken/);
      choose(0);
    }
    assert.match(scene.name,/4\/4 persuasive/);
    choose(0);
  }
});
