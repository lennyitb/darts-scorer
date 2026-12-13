import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../public/js/game.js';
import {mascotFor, turnKey, mascotStarting} from '../public/js/mascots.js';

const cfg=names=>({start:101,doubleOut:true,doubleIn:false,legsToWin:2,names});

test('Rosie gets the unicorn, Andy the calf, Lenny the sumo wrestler and Len the drag car, by first name in any case', ()=>{
  for(const n of ['Rosie','rosie',' ROSIE ','Rosie P']) assert.equal(mascotFor(n),'unicorn',n);
  for(const n of ['Andy','andy','Andy B']) assert.equal(mascotFor(n),'calf',n);
  for(const n of ['Lenny','lenny','Lenny P']) assert.equal(mascotFor(n),'sumo',n);
  for(const n of ['Len','len',' LEN ','Len P']) assert.equal(mascotFor(n),'drag',n);
  for(const n of ['Rose','Lena','Glen','Lennyx','Ambrosie','Andrew','Sandy','',null]) assert.equal(mascotFor(n),null,String(n));
});

test("a mascot shows as each of its player's turns starts, and not on undo or re-renders", ()=>{
  const g=Game.create(cfg(['Lenny','Rosie','Andy']));
  const key=()=>turnKey({game:g,setup:false});
  assert.equal(turnKey({game:g,setup:true}),null);
  let prev=key();
  assert.equal(mascotStarting(prev,key()),null);       // same turn, drawn again
  const step=want=>{g.submitTotal(20); const next=key(); assert.equal(mascotStarting(prev,next),want); prev=next;};
  step('unicorn'); step('calf'); step('sumo'); step('unicorn');
  g.undo(); g.undo(); const next=key();                   // back to Andy's earlier turn
  assert.equal(mascotStarting(prev,next),null);
});

test('a new game or leg that Rosie starts gets the unicorn', ()=>{
  const g=Game.create(cfg(['Rosie','Ann']));
  assert.equal(mascotStarting(null,turnKey({game:g})),'unicorn');
  assert.equal(mascotStarting({leg:1,n:0,name:'Rosie'},turnKey({game:g})),null);
});
