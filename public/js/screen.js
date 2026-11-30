/* The big screen (#/screen): a tab that only shows the game, with no controls, for a TV or a
   cast tab. The scorer tab sends it what to show over a BroadcastChannel (scorer.js). With no
   scorer tab open, it shows the game saved in localStorage and follows changes to it.
   Double-click or press F for full screen; the pointer hides when it stops moving. */
import {Game} from './game.js';
import {validConfig} from './scoring.js';
import {screenHtml} from './bigboard.js';
import {Awake} from './remote.js';
import {confetti, stopConfetti} from './confetti.js';
import {mascot, stopMascot, turnKey, mascotStarting} from './mascots.js';

const LS='darts-scorer-v1';
const root=document.getElementById('screen');
const awake=new Awake();
let turn, active=false, chan=null, view=null, heard=false, sizes={score:{w:400,h:160},avg:{w:400,h:160}}, idle=null, raf=0;

// A view from the scorer, checked before use since it crosses tabs.
function toView(v){
  if(!v||typeof v!=='object') return null;
  let game=null;
  const g=v.game;
  if(g&&g.state&&validConfig(g.state.config)&&Array.isArray(g.state.players)&&g.state.players.length>=1&&g.state.players.length<=6)
    game=new Game({state:g.state,done:Array.isArray(g.done)?g.done:[]});
  return {game,setup:!!v.setup,pending:v.pending&&typeof v.pending==='object'?v.pending:null,
    buffer:typeof v.buffer==='string'?v.buffer:'',msg:v.msg&&typeof v.msg==='object'?v.msg:null,
    phones:v.phones&&typeof v.phones==='object'&&typeof v.phones.code==='string'?v.phones:null};
}
function fromStorage(){
  try{const r=JSON.parse(localStorage.getItem(LS)||'null'); return toView({game:r&&r.state?r:null,setup:false});}
  catch(e){return toView({});}
}

function onMessage(e){
  const m=e.data; if(!m) return;
  if(m.type==='view'){heard=true; view=toView(m); render();}
  else if(m.type==='confetti') confetti(m.size==='leg'?'leg':'match');
}
// Without a scorer tab, a saved game changing in another tab (one with no BroadcastChannel) still shows.
function onStorage(e){if(e.key===LS&&!heard){view=fromStorage(); render();}}

function measure(){
  const out={};
  for(const k of ['score','avg']){
    const el=root.querySelector(`[data-plot="${k}"]`);
    out[k]=el?{w:el.clientWidth,h:el.clientHeight}:sizes[k];
  }
  return out;
}
function render(){
  if(!active) return;
  if(!view) view=fromStorage();
  if(view.game&&!view.game.over&&!view.setup) stopConfetti();
  root.innerHTML=screenHtml(view,sizes);
  // Rosie and Andy get their mascot as each of their turns starts; not when the tab first opens.
  const t=turnKey(view), kind=turn===undefined?null:mascotStarting(turn,t);
  if(kind) mascot(kind);
  turn=t;
  // The charts draw at their boxes' real size, so draw again if the layout gave them another.
  const m=measure();
  if(JSON.stringify(m)!==JSON.stringify(sizes)&&m.score.w>0){sizes=m; root.innerHTML=screenHtml(view,sizes);}
  fitVisits();
}
// Each box's row of this leg's scores keeps the newest: the oldest drop off the left as it fills.
function fitVisits(){
  for(const row of root.querySelectorAll('.bp-visits')){
    while(row.children.length>1&&row.scrollWidth>row.clientWidth+1) row.firstElementChild.remove();
  }
}
function onResize(){cancelAnimationFrame(raf); raf=requestAnimationFrame(render);}

function toggleFull(){if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); else document.documentElement.requestFullscreen().catch(()=>{});}
function onKey(e){if(active&&(e.key==='f'||e.key==='F')&&!e.metaKey&&!e.ctrlKey) toggleFull();}
function onMove(){
  document.body.classList.remove('screen-idle');
  clearTimeout(idle); idle=setTimeout(()=>document.body.classList.add('screen-idle'),2500);
}

export function setActive(on){
  if(on===active) return;
  active=on; root.hidden=!on;
  document.body.classList.toggle('screen-mode',on);
  if(on){
    view=fromStorage(); heard=false; turn=undefined;
    if(typeof BroadcastChannel==='function'){chan=new BroadcastChannel('darts-screen'); chan.onmessage=onMessage; chan.postMessage({type:'hello'});}
    addEventListener('storage',onStorage); addEventListener('resize',onResize);
    document.addEventListener('keydown',onKey); document.addEventListener('pointermove',onMove);
    root.addEventListener('dblclick',toggleFull);
    awake.hold(); onMove(); render();
  }else{
    if(chan){chan.close(); chan=null;}
    removeEventListener('storage',onStorage); removeEventListener('resize',onResize);
    document.removeEventListener('keydown',onKey); document.removeEventListener('pointermove',onMove);
    root.removeEventListener('dblclick',toggleFull);
    clearTimeout(idle); document.body.classList.remove('screen-idle');
    awake.release(); stopConfetti(); stopMascot(); root.innerHTML='';
  }
}
