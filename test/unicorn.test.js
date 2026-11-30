import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../public/js/game.js';
import {isRosie, turnKey, rosieTurnStarted} from '../public/js/unicorn.js';

test('isRosie matches the name Rosie, any case, and not names that only contain it', ()=>{
  for(const n of ['Rosie','rosie',' ROSIE ','Rosie P']) assert.ok(isRosie(n),n);
  for(const n of ['Rose','Ambrosie','', null]) assert.ok(!isRosie(n),String(n));
});

test("rosieTurnStarted fires as each of Rosie's turns starts, and not on undo or re-renders", ()=>{
  const g=Game.create({start:101,doubleOut:true,doubleIn:false,legsToWin:2,names:['Ann','Rosie']});
  const key=()=>turnKey({game:g,setup:false});
  assert.equal(turnKey({game:g,setup:true}),null);
  let prev=key();
  assert.ok(!rosieTurnStarted(prev,key()));          // same turn, drawn again
  g.submitTotal(20); let next=key();
  assert.ok(rosieTurnStarted(prev,next)); prev=next;  // Ann threw: Rosie is up
  g.submitTotal(20); next=key();
  assert.ok(!rosieTurnStarted(prev,next)); prev=next; // Ann is up
  g.submitTotal(20); next=key();
  assert.ok(rosieTurnStarted(prev,next)); prev=next;
  g.undo(); g.undo(); next=key();                      // back to Rosie's earlier turn
  assert.ok(!rosieTurnStarted(prev,next));
});

test('a new game or leg that Rosie starts gets the unicorn', ()=>{
  const g=Game.create({start:101,doubleOut:true,doubleIn:false,legsToWin:2,names:['Rosie','Ann']});
  assert.ok(rosieTurnStarted(null,turnKey({game:g})));
  assert.ok(!rosieTurnStarted({leg:1,n:0,name:'Rosie'},turnKey({game:g})));
});
