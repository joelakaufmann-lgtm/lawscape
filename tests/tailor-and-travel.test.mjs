import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { residents, characterEntries } from '../js/encounters.js';
import { MARS_JUSTICES, visitorStops, justiceZone } from '../js/data/mars-court.js';
import { CAMPUS } from '../js/data/campus.js';
import { LQ_FLOORS } from '../js/data/legalquants.js';
import { colors, cuts, fabrics, inks, neckwear, tieDesign } from '../js/data/neckwear.js';
import { wardrobePieces } from '../js/ui/wardrobe.js';
import { buildingRooms, mapStops } from '../js/ui/travel-map.js';
import { ZONES } from '../js/world/zones.js';
import { findPath } from '../js/engine/pathfind.js';
import { walkable } from '../server/movement.mjs';
import { presenceOf } from '../server/account-logic.mjs';

const act=(p,action,now=1000)=>applyAction(p,action,{now}).result;

test('the tie counter matches every cut, weave and swatch to one stable, purchasable design',()=>{
  const pieces=new Set();
  for(const [i,cut] of cuts.entries())for(const [j,weave] of fabrics.entries())for(const [k,color] of colors.entries()){
    const design=tieDesign(i,j,k);
    assert.equal(design.label,[cut,color,weave].join(' · '));
    assert.deepEqual(design.look,{cut:i,fabric:j,tie:inks[k]});
    assert.equal(design.price,i===2?45:35);
    pieces.add(design.id);
  }
  assert.equal(pieces.size,neckwear.length);
  assert.equal(new Set(inks).size,colors.length);
});

test('the tailor has accessible stations and the wardrobe displays only owned clothes at either location',()=>{
  const p=freshState(),room=ZONES.tailor;
  const walk=(x,y)=>walkable(room.id,x,y);
  for(const action of ['ties','wardrobe','hat_rack','tailoring']){
    const display=room.props.find(prop=>prop.interact?.action===action);
    const {x,y}=display.interact.standAt;
    assert.ok(!walk(display.x,display.y)&&walk(x,y));
    assert.ok(findPath(walk,room.w,room.h,room.spawn.x,room.spawn.y,x,y));
  }
  p.zone='tailor';p.gold=200;
  assert.deepEqual(wardrobePieces(p,'wardrobe'),[]);
  assert.deepEqual(wardrobePieces(p,'ties'),neckwear);
  const item=tieDesign(2,3,2);
  act(p,{type:'apprenticeship_buy_cosmetic',id:item.id,wear:false});
  assert.deepEqual(wardrobePieces(p,'wardrobe'),[item]);
  p.zone='apartment';
  assert.deepEqual(wardrobePieces(p,'wardrobe'),[item]);
  assert.deepEqual(wardrobePieces(p,'ties'),[]);
  assert.deepEqual(wardrobePieces(p,'shop'),[]);
  p.guestVisit=true;
  assert.deepEqual(wardrobePieces(p,'wardrobe'),[]);
  p.guestVisit=false;
  p.zone='office';
  assert.deepEqual(wardrobePieces(p,'wardrobe'),[]);
  p.apprenticeship.equipped=[item.id,'hat-fedora'];
  assert.deepEqual(normalizeSave(p).apprenticeship.equipped,[item.id]);
});

test('the original suit stays free after a paid fitting, a reload and an at-home change',()=>{
  let p=freshState();
  act(p,{type:'create_character',name:'Sky',appearance:{outfit:'skirt'}});
  const original=p.legacySuit;
  assert.equal(original.outfit,'skirt');
  p.zone='tailor';p.gold=100;
  assert.equal(act(p,{type:'buy_outfit',outfit:{...original,outfit:'trousers'}}).cost,100);
  p=normalizeSave(p);
  assert.equal(act(p,{type:'buy_outfit',outfit:original}).cost,0);
  assert.equal(p.gold,0);
  p.zone='apartment';
  act(p,{type:'wear_suit',index:0});
  assert.equal(p.outfit,'trousers');
  act(p,{type:'legacy_suit'});
  assert.equal(p.outfit,'skirt');
  assert.equal(p.outfits.length,1);
});

test('character slots omit identifying labels before contact and follow roaming judges after a save',()=>{
  const p=freshState();
  let entries=characterEntries(p,360);
  assert.equal(entries.unknown.length,residents.length);
  for(const entry of entries.unknown)assert.deepEqual(Object.keys(entry),['look']);
  p.zone='tailor';
  act(p,{type:'encounter',id:'tailor'});
  const judge=MARS_JUSTICES.find(j=>visitorStops.includes(justiceZone(j.justiceId,360)));
  p.zone=justiceZone(judge.justiceId,360);
  act(p,{type:'encounter',id:judge.justiceId},2000);
  entries=characterEntries(normalizeSave(p),610);
  assert.deepEqual(entries.known.map(e=>e.name),[judge.name,'Hem']);
  assert.equal(entries.known[0].place,p.zone);
  assert.equal(entries.known[0].current,justiceZone(judge.justiceId,610));
  assert.equal(entries.unknown.length,residents.length-2);
  assert.equal('met' in presenceOf({character:p}),false);
});

test('interactive map callouts group every room behind its actual street door',()=>{
  const streetDoors=ZONES.street.portals.map(door=>door.to);
  for(const [id,left,x,y] of mapStops){
    assert.ok(streetDoors.includes(id),left);
    assert.ok(x>0&&x<100&&y>0&&y<100);
  }
  const groups=streetDoors.flatMap(buildingRooms);
  assert.deepEqual(groups.sort(),Object.keys(CAMPUS).filter(id=>id!=='street').sort());
  assert.deepEqual(buildingRooms('lq_lobby').sort(),[...LQ_FLOORS].sort());
  assert.deepEqual(buildingRooms('judges_chambers').sort(),['district_court','judges_chambers']);
});
