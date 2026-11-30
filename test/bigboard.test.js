import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../public/js/game.js';
import {checkout, checkouts} from '../public/js/scoring.js';
import {matchVisits, trends, screenHtml} from '../public/js/bigboard.js';

test('checkouts leads with the same route as checkout, and offers distinct alternatives', ()=>{
  for(let r=2;r<=170;r++) for(let l=1;l<=3;l++) assert.deepEqual(checkouts(r,l)[0]??null,checkout(r,l),`${r} with ${l}`);
  const routes=checkouts(81,3);
  assert.equal(routes.length,4);
  assert.equal(new Set(routes.map(r=>r[0]+'>'+r.at(-1))).size,4);
  assert.deepEqual(checkouts(169,3),[]);
  assert.deepEqual(checkouts(171,3),[]);
  assert.deepEqual(checkouts(170,2),[]);
});

const cfg={start:101,doubleOut:true,doubleIn:false,legsToWin:2,names:['Ann','Bob']};

test('matchVisits and trends follow legs and the rotating starter', ()=>{
  const g=Game.create(cfg);
  g.submitTotal(60); g.submitTotal(45);          // Ann 41, Bob 56
  const p=g.submitTotal(41); g.confirmCheckout(p,2); // Ann wins leg 1
  g.nextLeg();                                   // Bob starts leg 2
  g.submitTotal(60); g.submitTotal(20);
  const legs=matchVisits(g.state,g.done);
  assert.equal(legs.length,2);
  assert.deepEqual(legs[0].map(v=>[v.seat,v.pts]),[[0,60],[1,45],[0,41]]);
  assert.deepEqual(legs[1].map(v=>[v.seat,v.pts]),[[1,60],[0,20]]);
  const t=trends(g.state,g.done);
  assert.deepEqual(t.breaks,[2]);
  assert.deepEqual(t.seats[1].leg.map(v=>v.pts),[60]);
  // Ann: 60 + 41 in 5 darts, then 20 in 3: (121/8)*3
  assert.equal(t.seats[0].run.at(-1)[1].toFixed(2),(121/8*3).toFixed(2));
});

test('screenHtml shows each player, the checkout routes, and escapes names', ()=>{
  const g=Game.create({...cfg,names:['<b>x</b>','Bob']});
  g.submitTotal(60);
  const size={w:400,h:160};
  const h=screenHtml({game:g,setup:false,pending:null,buffer:'',msg:{t:'Hi',kind:'good'},phones:null},{score:size,avg:size});
  assert.ok(h.includes('&lt;b&gt;x&lt;/b&gt;') && !h.includes('<b>x</b>'));
  assert.ok(h.includes('class="bp-co"'));      // 41 left is a finish
  assert.ok(h.includes('<svg class="tchart"'));
  assert.ok(h.includes('bs-banner good'));
  assert.ok(screenHtml({game:null},{score:size,avg:size}).includes('Start a game'));
});

test('straight out has routes too, and every player box keeps its checkout column', ()=>{
  assert.deepEqual(checkouts(60,3,4,false)[0],['T20']);
  assert.deepEqual(checkouts(180,3,4,false),[['T20','T20','T20']]);
  assert.deepEqual(checkouts(181,3,4,false),[]);
  for(const doubleOut of [true,false]){
    const g=Game.create({...cfg,start:501,doubleOut,names:['A','B','C']});
    g.submitTotal(180);
    const size={w:400,h:160};
    const h=screenHtml({game:g,setup:false,pending:null,buffer:'',msg:null,phones:null},{score:size,avg:size});
    assert.equal(h.match(/class="bp-co"/g).length,3);
  }
});
