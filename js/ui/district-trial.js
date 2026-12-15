import { DISTRICT_VISITORS } from '../data/mars-court.js';
import { districtSteps, judges } from '../data/district-trial.js';
import { Actor } from '../entities/actor.js';
import { ZONES } from '../world/zones.js';

function add(parent,tag,text,cls) {
  const node=document.createElement(tag);
  if (cls) node.className=cls;
  if (text) node.textContent=text;
  parent.append(node);
  return node;
}

function portrait(parent,person) {
  const canvas=add(parent,'canvas');
  canvas.width=144;
  canvas.height=208;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  new Actor(0,0,person.look).draw(ctx,36,98,0);
}
function button(parent,text,fn) {
  const b=add(parent,'button',text);
  b.type='button';
  b.onclick=fn;
  return b;
}

// One private rehearsal per play session, including on the firm server.
// No trial input, ruling or notes enter firm chat or the mineral case file.
export function createDistrictTrial(openPanel,close) {
  const actors = new Map(['tailor','prosecutor','defender','widget_exec'].flatMap(room =>
    ZONES[room].npcs.map(person=>[person.id,person])));
  const seated=new Map(['tailor','moneybags','preet_bharara','john_adams'].map(id=>{
    const actor=new Actor(0,0,actors.get(id).look);
    actor.activity='sitting';
    actor.backView=id!=='tailor';
    return [id,actor];
  }));
  let judge=null, steps, turn, witness=null, record=[];
  function reset() {
    judge=null;
    steps=null;
    turn=null;
    takeStand(null);
    record=[];
  }
  function takeStand(id) {
    if(witness) witness.backView=true;
    witness=seated.get(id) || null;
    if(witness) witness.backView=false;
  }
  function advance(next) {
    if(next==='pick') reset();
    else {
      turn=next;
      if(turn==='direct') takeStand('tailor');
      if(turn==='defendant') takeStand('moneybags');
      if(turn==='gap'||turn==='signature') takeStand(null);
      if(turn==='receipt' && !witness) takeStand('moneybags');
    }
    open();
  }
  function invite(visitor) {
    if(judge?.justiceId===visitor.justiceId) return open();
    reset();
    judge=visitor;
    steps=districtSteps(judge.justiceId);
    advance('call');
  }
  function open() {
    const body=openPanel(judge?'Mars v. Moneybags':'Select judge');
    body.scrollTop=0;
    const panel=add(body,'section',null,'npc-panel');
    add(panel,'small','DISTRICT COURT OF MARS   /   FICTIONAL PRACTICE   /   PRIVATE');
    if(!judge) {
      add(panel,'strong','Mars v. Moneybags · The parcel at Gate 4');
      add(panel,'p','Choose a visiting judge to preside. Direct the DA and defense, question Hem and Mr. Moneybags, and test whether the exhibits support a finding.');
      const grid=add(panel,'div',null,'district-grid');
      for (const person of DISTRICT_VISITORS) {
        const b=button(grid,'',()=>invite(person));
        portrait(b,person);
        const text=add(b,'span');
        add(text,'strong','Ask '+person.name+' to preside');
        add(text,'small',judges[person.justiceId]);
      }
    } else {
      const [id,line,,prompt,choices,stage]=steps[turn];
      const person=id===judge.justiceId ? judge : actors.get(id);
      add(panel,'strong',judge.name+' presiding · '+stage);
      const card=add(panel,'article',null,'npc-card district-speaker');
      portrait(card,person);
      const speech=add(card,'div');
      add(speech,'small',person.name);
      add(speech,'p',line);
      add(panel,'p',prompt);
      const next=add(panel,'div',null,'district-choices');
      for(const [key,label] of choices) button(next,label,()=>{
        record.push(person.name+' — '+line,label);
        advance(key);
      });
    }
    const facts=add(panel,'details');
    facts.open=!judge || turn==='call';
    add(facts,'summary','Gate Rule 4 and exhibits');
    add(facts,'p','The fictional rule prohibits knowingly moving restricted goods past inspection without a permit. Customs found restricted spores under blue cloth at Gate 4. There was no permit. Identity and knowledge are contested.');
    add(facts,'p','A · The receipt bears Mr. Moneybags’ signature for blue cloth ordered by Widget. It lists no parcel.');
    add(facts,'p','B · A still from the gate shows a hooded person pushing a cart carrying the cloth. The face is obscured.');
    add(facts,'small','Preet Bharara prosecutes. John Adams defends Mr. Moneybags, who elects to testify after Hem. This exercise leaves Lithy-Um’s file unchanged.');
    if (judge) {
      const transcript=add(panel,'details');
      add(transcript,'summary','Copperfield’s practice notes · '+record.length/2+' choices');
      for (const entry of record) add(transcript,'p',entry);
      if(!record.length) add(transcript,'p','Ready for your first question, counselor.');
      const bar=add(panel,'div',null,'npc-actions');
      button(bar,'View courtroom',close);
      button(bar,'Adjourn and select judge',()=>advance('pick'));
      add(panel,'small','Return to the bench to resume this session. Adjourning or reloading clears the notes.');
    }
  }
  function atTable(id) {
    const actor=seated.get(id);
    return judge && actor!==witness ? actor : null;
  }
  return {open,invite,reset,atTable,get judge(){return judge;},get witness(){return witness;}};
}
