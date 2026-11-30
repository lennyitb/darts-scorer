/* Rosie's turn: a unicorn prances across the big screen under a rainbow for a few seconds each
   time her turn starts. It sits above the board with pointer-events off, so nothing waits on it.
   The turn logic is pure so tests can drive it; the overlay needs a DOM. */

export const isRosie=name=>/^rosie\b/i.test(String(name||'').trim());

// Where the match is, to tell a new turn from a re-render, a typed digit or an undo.
// Null while there is nothing to throw at: no game, the setup screen, or a won leg.
export function turnKey(view){
  const g=view&&view.game;
  if(!g||view.setup||g.over) return null;
  return {leg:g.state.leg,n:g.state.visits.length,name:g.cur&&g.cur.name};
}
// Did Rosie's turn just start? A new visit or a new leg counts; going back with undo does not.
export function rosieTurnStarted(prev,next){
  if(!next||!isRosie(next.name)) return false;
  if(!prev) return next.n===0;
  return next.leg!==prev.leg||next.n>prev.n;
}

const DUR=4200;
const BANDS=['#e8463c','#f58a2c','#f6c93b','#4cb85c','#3b8fd9','#7d55c7'];

// An original drawing: a white unicorn facing right, rainbow mane and tail, gold horn.
const UNICORN=`<svg class="uc-svg" viewBox="0 0 220 170" aria-hidden="true">
  <defs><linearGradient id="ucHorn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e2a520"/><stop offset="1" stop-color="#ffe38a"/></linearGradient></defs>
  <g class="uc-tail" fill="none" stroke-linecap="round" stroke-width="7">
    <path d="M52 72 C30 66 18 82 14 104" stroke="${BANDS[0]}"/>
    <path d="M52 76 C34 74 26 92 26 112" stroke="${BANDS[2]}"/>
    <path d="M53 80 C40 84 36 100 40 118" stroke="${BANDS[3]}"/>
    <path d="M54 84 C46 92 48 108 54 122" stroke="${BANDS[5]}"/>
  </g>
  <g class="uc-leg uc-lb"><rect x="58" y="92" width="13" height="50" rx="6" fill="#ebe6f2"/><rect x="57" y="134" width="15" height="10" rx="3" fill="#8a6fb0"/></g>
  <g class="uc-leg uc-lf"><rect x="132" y="92" width="13" height="50" rx="6" fill="#ebe6f2"/><rect x="131" y="134" width="15" height="10" rx="3" fill="#8a6fb0"/></g>
  <ellipse cx="100" cy="86" rx="52" ry="27" fill="#fff" stroke="#d9d2e6" stroke-width="2"/>
  <g class="uc-leg uc-rb"><rect x="70" y="94" width="13" height="50" rx="6" fill="#fff" stroke="#d9d2e6" stroke-width="2"/><rect x="69" y="136" width="15" height="10" rx="3" fill="#a589cf"/></g>
  <g class="uc-leg uc-rf"><rect x="120" y="94" width="13" height="50" rx="6" fill="#fff" stroke="#d9d2e6" stroke-width="2"/><rect x="119" y="136" width="15" height="10" rx="3" fill="#a589cf"/></g>
  <path d="M126 78 C132 58 140 42 152 30 L172 44 C160 56 152 74 148 94 Z" fill="#fff" stroke="#d9d2e6" stroke-width="2" stroke-linejoin="round"/>
  <g class="uc-head">
    <path d="M150 24 C160 16 178 20 192 36 C198 42 198 50 190 52 C180 54 168 52 160 48 C150 44 144 34 150 24 Z" fill="#fff" stroke="#d9d2e6" stroke-width="2" stroke-linejoin="round"/>
    <path d="M158 22 L154 8 L166 18 Z" fill="#fff" stroke="#d9d2e6" stroke-width="2" stroke-linejoin="round"/>
    <path d="M168 20 L184 -6 L176 24 Z" fill="url(#ucHorn)" stroke="#c98d12" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M173 15 L180 13 M171 19 L178 17 M175 10 L181 8" stroke="#c98d12" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M168 33 q4 -4 8 0" fill="none" stroke="#2b2340" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="176" cy="42" r="4.5" fill="#f7a8c4" opacity=".8"/>
    <circle cx="190" cy="45" r="1.6" fill="#b49cc9"/>
  </g>
  <g class="uc-mane" fill="none" stroke-linecap="round" stroke-width="8">
    <path d="M152 26 C140 30 134 42 132 54" stroke="${BANDS[0]}"/>
    <path d="M146 36 C136 44 130 56 128 68" stroke="${BANDS[1]}"/>
    <path d="M141 48 C132 56 128 68 126 80" stroke="${BANDS[2]}"/>
    <path d="M158 20 C150 14 142 16 138 22" stroke="${BANDS[4]}"/>
  </g>
</svg>`;

function rainbow(){
  // Six bands, widest first, each drawn in from the left as the unicorn runs under it.
  let p='';
  BANDS.forEach((c,i)=>{const r=560-i*34;
    p+=`<path d="M${800-r} 900 A${r} ${r*0.92} 0 0 1 ${800+r} 900" stroke="${c}" pathLength="1"/>`;});
  return `<svg class="uc-rainbow" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="none" stroke-width="36">${p}</g></svg>`;
}
function sparkles(){
  let s='';
  for(let i=0;i<14;i++){
    const x=6+i*6.6+(i%3)*2, y=18+((i*37)%45), d=(i*0.17+0.3).toFixed(2), z=(0.7+(i%4)*0.25).toFixed(2);
    s+=`<i style="left:${x}vw;top:${y}vh;animation-delay:${d}s;--z:${z}">✦</i>`;
  }
  return `<div class="uc-sparkles" aria-hidden="true">${s}</div>`;
}

let timer=0;
export function unicorn(){
  stopUnicorn();
  const el=document.createElement('div');
  el.className='uc'; el.id='unicorn'; el.setAttribute('aria-hidden','true');
  el.innerHTML=rainbow()+sparkles()+`<div class="uc-run"><div class="uc-bob">${UNICORN}</div></div>`;
  document.body.appendChild(el);
  timer=setTimeout(stopUnicorn,DUR);
}
export function stopUnicorn(){
  clearTimeout(timer);
  const el=document.getElementById('unicorn'); if(el) el.remove();
}
