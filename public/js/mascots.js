/* Turn mascots on the big screen: for a few seconds as a player's turn starts, Rosie gets a
   unicorn prancing under a rainbow and Andy a young bull trotting over a meadow. Each sits above
   the board with pointer-events off, so nothing waits on it.
   The turn logic is pure so tests can drive it; the overlay needs a DOM. */

const word=w=>name=>new RegExp('^'+w+'\\b','i').test(String(name||'').trim());
export const isRosie=word('rosie'), isAndy=word('andy');
// Which mascot a player gets, if any.
export function mascotFor(name){return isRosie(name)?'unicorn':isAndy(name)?'calf':null;}

// Where the match is, to tell a new turn from a re-render, a typed digit or an undo.
// Null while there is nothing to throw at: no game, the setup screen, or a won leg.
export function turnKey(view){
  const g=view&&view.game;
  if(!g||view.setup||g.over) return null;
  return {leg:g.state.leg,n:g.state.visits.length,name:g.cur&&g.cur.name};
}
// Did a turn just start? A new visit or a new leg counts; going back with undo does not.
export function turnStarted(prev,next){
  if(!next) return false;
  if(!prev) return next.n===0;
  return next.leg!==prev.leg||next.n>prev.n;
}
// The mascot to show for this change of view, or null.
export function mascotStarting(prev,next){return turnStarted(prev,next)?mascotFor(next.name):null;}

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

// An original drawing: a young brown bull facing right, with white patches, nub horns and big eyes.
const CALF=`<svg class="uc-svg" viewBox="0 0 220 170" aria-hidden="true">
  <path class="uc-tail" d="M50 78 C38 80 34 92 36 106" fill="none" stroke="#8a5530" stroke-width="5" stroke-linecap="round"/>
  <path class="uc-tail" d="M36 104 c-6 2 -6 10 -2 14 c2 -4 6 -4 8 -2 c0 -6 -2 -10 -6 -12 Z" fill="#4a2f1c"/>
  <g class="uc-leg uc-lb"><rect x="58" y="92" width="14" height="48" rx="6" fill="#8a5530"/><rect x="57" y="132" width="16" height="11" rx="3" fill="#3a271a"/></g>
  <g class="uc-leg uc-lf"><rect x="132" y="92" width="14" height="48" rx="6" fill="#8a5530"/><rect x="131" y="132" width="16" height="11" rx="3" fill="#3a271a"/></g>
  <ellipse cx="100" cy="86" rx="52" ry="28" fill="#b0703f"/>
  <path d="M74 66 c12 -6 26 -2 28 10 c2 12 -10 20 -22 18 c-10 -2 -14 -20 -6 -28 Z" fill="#f6ede0"/>
  <ellipse cx="128" cy="100" rx="12" ry="8" fill="#f6ede0"/>
  <g class="uc-leg uc-rb"><rect x="70" y="94" width="14" height="48" rx="6" fill="#b0703f"/><rect x="69" y="134" width="16" height="11" rx="3" fill="#4a2f1c"/><rect x="70" y="124" width="14" height="10" fill="#f6ede0"/></g>
  <g class="uc-leg uc-rf"><rect x="120" y="94" width="14" height="48" rx="6" fill="#b0703f"/><rect x="119" y="134" width="16" height="11" rx="3" fill="#4a2f1c"/></g>
  <path d="M128 72 C134 60 142 52 152 48 L166 66 C158 74 152 86 148 98 Z" fill="#b0703f"/>
  <g class="uc-head">
    <ellipse cx="146" cy="44" rx="13" ry="6" fill="#a0653a" transform="rotate(-25 146 44)"/>
    <ellipse cx="146" cy="44" rx="8" ry="3" fill="#f2b5a8" transform="rotate(-25 146 44)"/>
    <ellipse cx="196" cy="40" rx="13" ry="6" fill="#a0653a" transform="rotate(20 196 40)"/>
    <path d="M158 34 q-4 -12 4 -16 q0 8 4 12 Z" fill="#f3e3b8" stroke="#d8c08a" stroke-width="1.2"/>
    <path d="M184 32 q4 -12 -4 -16 q0 8 -4 12 Z" fill="#f3e3b8" stroke="#d8c08a" stroke-width="1.2"/>
    <circle cx="170" cy="56" r="25" fill="#b0703f"/>
    <path d="M164 32 c4 -6 10 -6 12 0 c4 -4 8 0 6 4 c-6 2 -14 2 -18 -4 Z" fill="#7a4626"/>
    <ellipse cx="174" cy="74" rx="19" ry="13" fill="#f4b8a6"/>
    <ellipse cx="167" cy="74" rx="2.6" ry="3.4" fill="#b56e62"/><ellipse cx="181" cy="74" rx="2.6" ry="3.4" fill="#b56e62"/>
    <path d="M168 82 q6 4 12 0" fill="none" stroke="#b56e62" stroke-width="2" stroke-linecap="round"/>
    <circle cx="160" cy="52" r="6.5" fill="#2a1d14"/><circle cx="181" cy="52" r="6.5" fill="#2a1d14"/>
    <circle cx="162" cy="50" r="2.4" fill="#fff"/><circle cx="183" cy="50" r="2.4" fill="#fff"/>
    <circle cx="158" cy="55" r="1" fill="#fff"/><circle cx="179" cy="55" r="1" fill="#fff"/>
    <ellipse cx="152" cy="64" rx="5" ry="3" fill="#f08f8f" opacity=".55"/><ellipse cx="190" cy="64" rx="5" ry="3" fill="#f08f8f" opacity=".55"/>
  </g>
</svg>`;

function meadow(){
  // A green hill rising from the bottom, dotted with daisies.
  let f='';
  for(let i=0;i<11;i++){const x=90+i*142+(i%2)*40, y=842+((i*29)%40);
    f+=`<g transform="translate(${x} ${y})"><circle r="9" fill="#fff" stroke="#fff" stroke-width="10" stroke-dasharray="3 3"/><circle r="6" fill="#f6c93b"/></g>`;}
  return `<svg class="uc-rainbow calf-meadow" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M-20 900 C300 780 600 760 800 800 C1000 760 1300 770 1620 900 Z" fill="#7cc46a"/>
    <path d="M-20 900 C340 830 640 820 800 850 C1000 820 1300 830 1620 900 Z" fill="#5fae52"/>${f}</svg>`;
}
function hearts(){
  let s='';
  for(let i=0;i<12;i++){
    const x=8+i*7.4+(i%3)*2, y=30+((i*31)%40), d=(i*0.2+0.3).toFixed(2), z=(0.7+(i%4)*0.25).toFixed(2);
    s+=`<i style="left:${x}vw;top:${y}vh;animation-delay:${d}s;--z:${z}">♥</i>`;
  }
  return `<div class="uc-sparkles calf-hearts" aria-hidden="true">${s}</div>`;
}

let timer=0;
// kind: 'unicorn' or 'calf'.
export function mascot(kind){
  stopMascot();
  const el=document.createElement('div');
  el.className='uc '+kind; el.id='mascot'; el.setAttribute('aria-hidden','true');
  el.innerHTML=kind==='calf'
    ? meadow()+hearts()+`<div class="uc-run"><div class="uc-bob">${CALF}</div></div>`
    : rainbow()+sparkles()+`<div class="uc-run"><div class="uc-bob">${UNICORN}</div></div>`;
  document.body.appendChild(el);
  timer=setTimeout(stopMascot,DUR);
}
export function stopMascot(){
  clearTimeout(timer);
  const el=document.getElementById('mascot'); if(el) el.remove();
}
