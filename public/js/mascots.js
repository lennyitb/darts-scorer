/* Turn mascots on the big screen: for a few seconds as a player's turn starts, Rosie gets a
   unicorn prancing under a rainbow, Andy a young bull trotting over a meadow, Lenny a sumo
   wrestler rolling across a sandy ring and Len a flaming drag car launching down the strip. Each sits above
   the board with pointer-events off, so nothing waits on it.
   The turn logic is pure so tests can drive it; the overlay needs a DOM. */

const word=w=>name=>new RegExp('^'+w+'\\b','i').test(String(name||'').trim());
export const isRosie=word('rosie'), isAndy=word('andy'), isLenny=word('lenny'), isLen=word('len');
// Which mascot a player gets, if any.
export function mascotFor(name){return isRosie(name)?'unicorn':isAndy(name)?'calf':isLenny(name)?'sumo':isLen(name)?'drag':null;}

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

// An original drawing: a round, cheerful sumo wrestler curled up into a ball, so he can roll.
const SUMO=`<svg class="uc-svg sumo-svg" viewBox="0 0 200 200" aria-hidden="true">
  <circle cx="100" cy="104" r="84" fill="#f2c79e" stroke="#c99468" stroke-width="3"/>
  <path d="M40 150 q-14 18 4 26 q16 4 22 -12 Z" fill="#eebb8e" stroke="#c99468" stroke-width="2.5"/>
  <path d="M160 150 q14 18 -4 26 q-16 4 -22 -12 Z" fill="#eebb8e" stroke="#c99468" stroke-width="2.5"/>
  <path d="M22 118 q78 30 156 0 l-4 26 q-74 26 -148 0 Z" fill="#2c3e8c" stroke="#1b2760" stroke-width="2.5"/>
  <path d="M92 124 l-4 34 h24 l-4 -34 Z" fill="#2c3e8c" stroke="#1b2760" stroke-width="2.5"/>
  <path d="M94 158 v14 M100 158 v16 M106 158 v14" stroke="#1b2760" stroke-width="3" stroke-linecap="round"/>
  <path d="M70 98 q30 16 60 0" fill="none" stroke="#c99468" stroke-width="3" stroke-linecap="round"/>
  <circle cx="100" cy="112" r="3" fill="#c99468"/>
  <path d="M30 92 q-20 -8 -16 -30 q10 -6 22 4 q6 10 6 24 Z" fill="#eebb8e" stroke="#c99468" stroke-width="2.5"/>
  <path d="M170 92 q20 -8 16 -30 q-10 -6 -22 4 q-6 10 -6 24 Z" fill="#eebb8e" stroke="#c99468" stroke-width="2.5"/>
  <circle cx="100" cy="58" r="36" fill="#f6d0aa" stroke="#c99468" stroke-width="3"/>
  <path d="M68 46 q4 -26 32 -28 q28 2 32 28 q-14 -10 -32 -10 q-18 0 -32 10 Z" fill="#1e1a1a"/>
  <ellipse cx="100" cy="18" rx="9" ry="6" fill="#1e1a1a"/><path d="M95 16 q5 -12 14 -10 q-4 4 -6 10 Z" fill="#1e1a1a"/>
  <path d="M84 48 l10 4 M116 48 l-10 4" stroke="#1e1a1a" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M83 58 q5 -6 10 0 M107 58 q5 -6 10 0" fill="none" stroke="#1e1a1a" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="78" cy="68" rx="6" ry="4" fill="#f09a8a" opacity=".6"/><ellipse cx="122" cy="68" rx="6" ry="4" fill="#f09a8a" opacity=".6"/>
  <path d="M88 72 q12 12 24 0 Z" fill="#8a3a3a" stroke="#1e1a1a" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

function ring(){
  // A sandy ring floor with a straw border along the bottom.
  return `<svg class="uc-rainbow sumo-ring" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M-20 900 L-20 800 Q800 740 1620 800 L1620 900 Z" fill="#e3cc94"/>
    <path d="M-20 800 Q800 740 1620 800" fill="none" stroke="#b58e4a" stroke-width="16" stroke-dasharray="40 10"/></svg>`;
}
function dust(){
  // Puffs of sand kicked up behind him, timed to his trip across.
  let s='';
  for(let i=0;i<9;i++){const x=4+i*11, d=(0.25+i*0.38).toFixed(2);
    s+=`<i style="left:${x}vw;animation-delay:${d}s"></i>`;}
  return `<div class="sumo-dust" aria-hidden="true">${s}</div>`;
}

// An original drawing: a long, low dragster facing right, huge slicks at the back, skinny
// front wheels, a tall rear wing, flame decals and fire roaring out of the exhaust headers.
const WHEEL=(cx,cy,r,hub)=>`<g class="drag-wheel" style="transform-origin:${cx}px ${cy}px">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#1b1b1f"/><circle cx="${cx}" cy="${cy}" r="${r-4}" fill="none" stroke="#333" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="${hub}" fill="#c9ccd4" stroke="#8d929c" stroke-width="2"/>
    <path d="M${cx-hub} ${cy} H${cx+hub} M${cx} ${cy-hub} V${cy+hub}" stroke="#8d929c" stroke-width="3"/></g>`;
const DRAG=`<svg class="uc-svg drag-svg" viewBox="0 0 400 140" aria-hidden="true">
  <defs>
    <linearGradient id="dgBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3b2f"/><stop offset="1" stop-color="#a0140e"/></linearGradient>
    <linearGradient id="dgFire" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6b0"/><stop offset=".35" stop-color="#ffc21a"/><stop offset=".7" stop-color="#ff6a00"/><stop offset="1" stop-color="#d81e00" stop-opacity="0"/></linearGradient>
  </defs>
  <g class="drag-flame drag-flame-back">
    <path d="M70 66 C40 50 18 62 -40 52 C-6 70 -30 78 -70 82 C-20 88 20 92 70 84 Z" fill="url(#dgFire)"/>
    <path d="M70 70 C50 64 34 70 0 66 C24 76 10 80 -14 84 C20 86 44 86 70 80 Z" fill="#fff3a0" opacity=".85"/>
  </g>
  <g class="drag-flame drag-flame-up">
    <path d="M92 52 C84 30 96 22 86 0 C104 14 100 24 108 30 C110 18 118 14 116 4 C128 22 122 40 112 52 Z" fill="url(#dgFire)" transform="rotate(-30 100 52)"/>
    <path d="M98 52 C94 40 100 34 96 24 C106 32 104 42 108 52 Z" fill="#fff3a0" transform="rotate(-30 100 52)"/>
  </g>
  <path d="M60 22 L104 22 L108 30 L64 30 Z" fill="#1e1e24"/>
  <path d="M80 30 L86 60 M96 30 L94 60" stroke="#3a3a44" stroke-width="4"/>
  <path d="M62 64 L112 50 L150 50 L170 40 L196 40 L206 52 L392 74 Q398 80 390 84 L112 90 L62 88 Z" fill="url(#dgBody)" stroke="#6e0c08" stroke-width="2" stroke-linejoin="round"/>
  <path d="M206 58 C236 54 250 66 280 62 C266 70 296 72 316 70 C292 78 252 78 210 80 Z" fill="#ffb01f"/>
  <path d="M214 62 C236 60 246 68 266 66 C254 72 236 74 216 76 Z" fill="#ffe36a"/>
  <path d="M170 40 Q182 24 196 40 Z" fill="#9fd6ff" stroke="#1e1e24" stroke-width="2"/>
  <circle cx="183" cy="34" r="8" fill="#f4f4f4" stroke="#1e1e24" stroke-width="2"/><path d="M178 32 h11" stroke="#1e1e24" stroke-width="3"/>
  <rect x="104" y="38" width="44" height="14" rx="3" fill="#c9ccd4" stroke="#6b707a" stroke-width="2"/>
  <path d="M110 38 v-8 M120 38 v-10 M130 38 v-10 M140 38 v-8" stroke="#8d929c" stroke-width="5" stroke-linecap="round"/>
  <text x="300" y="82" font-family="Impact,Arial Black,sans-serif" font-size="16" fill="#fff" font-style="italic">LEN</text>
  ${WHEEL(86,96,38,13)}
  ${WHEEL(372,116,16,6)}
</svg>`;

function strip(){
  // An asphalt drag strip with a white starting line and dashed lane markings, smoke at the line.
  return `<svg class="uc-rainbow drag-strip" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect x="-20" y="770" width="1640" height="140" fill="#2b2b30"/>
    <rect x="-20" y="770" width="1640" height="8" fill="#55555c"/>
    <path d="M-20 840 H1620" stroke="#f2f2f2" stroke-width="6" stroke-dasharray="70 50"/>
    <rect x="300" y="778" width="10" height="122" fill="#f2f2f2"/></svg>`;
}
function smoke(){
  // Tire smoke billowing off the slicks during the burnout.
  let s='';
  for(let i=0;i<10;i++){const x=(i%5)*3, d=(0.15+i*0.12).toFixed(2), z=(0.8+(i%3)*0.35).toFixed(2);
    s+=`<i style="left:${x}vw;animation-delay:${d}s;--z:${z}"></i>`;}
  return `<div class="drag-smoke" aria-hidden="true">${s}</div>`;
}

const FLAME=`<svg viewBox="0 0 60 100" aria-hidden="true">
  <path d="M30 100 C6 100 0 80 6 62 C10 50 4 40 10 26 C14 40 22 42 22 30 C22 18 28 8 26 0 C40 14 48 30 44 46 C50 42 52 36 52 30 C60 46 62 64 56 80 C52 92 42 100 30 100 Z" fill="url(#dgWall)"/>
  <path d="M30 100 C18 100 14 90 16 80 C18 72 22 70 22 62 C28 68 30 74 32 66 C34 60 34 54 32 48 C42 58 46 72 44 84 C42 94 36 100 30 100 Z" fill="#fff3a0"/></svg>`;
function fireWall(){
  // A wall of flames that erupts along the strip right behind the car as it launches, plus
  // embers floating up. The launch is an ease-in, so the delays grow with the square root.
  let s=`<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="dgWall" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#ffd23a"/><stop offset=".45" stop-color="#ff7a00"/><stop offset="1" stop-color="#d81e00"/></linearGradient></defs></svg>`;
  for(let i=0;i<26;i++){const f=i/25, x=(f*104-4).toFixed(1), d=(1.9+1.3*Math.sqrt(f)).toFixed(2),
    z=(0.8+((i*7)%5)*0.22).toFixed(2), fl=(0.11+(i%4)*0.03).toFixed(2);
    s+=`<i style="left:${x}vw;animation-delay:${d}s,${d}s;--z:${z};--fl:${fl}s">${FLAME}</i>`;}
  let e='';
  for(let i=0;i<24;i++){const x=(3+((i*41)%96)).toFixed(0), d=(2.1+((i*13)%14)*0.1).toFixed(2), z=(0.6+(i%3)*0.4).toFixed(2);
    e+=`<b style="left:${x}vw;animation-delay:${d}s;--z:${z}"></b>`;}
  return `<div class="drag-glow"></div><div class="drag-wall" aria-hidden="true">${s}${e}</div>`;
}

let timer=0;
// kind: 'unicorn', 'calf', 'sumo' or 'drag'.
export function mascot(kind){
  stopMascot();
  const el=document.createElement('div');
  el.className='uc '+kind; el.id='mascot'; el.setAttribute('aria-hidden','true');
  const run=art=>`<div class="uc-run"><div class="uc-bob">${art}</div></div>`;
  el.innerHTML=kind==='drag'?strip()+smoke()+fireWall()+'<div class="drag-trail"></div>'+run(DRAG)
    :kind==='sumo'?ring()+dust()+run(SUMO)
    :kind==='calf'?meadow()+hearts()+run(CALF)
    :rainbow()+sparkles()+run(UNICORN);
  document.body.appendChild(el);
  timer=setTimeout(stopMascot,DUR);
}
export function stopMascot(){
  clearTimeout(timer);
  const el=document.getElementById('mascot'); if(el) el.remove();
}
