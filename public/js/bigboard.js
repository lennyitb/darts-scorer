/* The big screen's markup: a box per player with the score and its checkout routes, and a bar
   along the bottom with the match's trends. Pure functions with no DOM, so they load in Node.
   The view may come from another tab or a saved game, so every value goes through esc(). */
import {checkouts, scoreVisit, applyVisit, newStats} from './scoring.js';
import {esc, avg, chipClass, slots, entryHtml, statsTable} from './board.js';
import {qrSvg} from './qr.js';

/* ---------- Data ---------- */
// Every visit of the match, leg by leg: [{seat, round, pts, darts, bust, checkout}].
// done holds the finished legs' logs; each leg's starter steps back one seat from the current leg's.
export function matchVisits(state,done=[]){
  const cfg=state.config, n=state.players.length, legs=[...done,state.visits||[]], L=legs.length;
  return legs.map((visits,j)=>{
    const starter=((state.legStarter-(L-1-j))%n+n)%n, out=[];
    const ps=state.players.map(()=>({remaining:cfg.start,opened:!cfg.doubleIn,legs:0,last:null,st:newStats()}));
    try{
      visits.forEach((e,i)=>{
        const seat=(starter+i)%n, c=scoreVisit(cfg,ps[seat],e); applyVisit(ps[seat],c);
        out.push({seat,round:Math.floor(i/n),pts:c.bust?0:c.pts,darts:c.darts,bust:!!c.bust,checkout:!!c.checkout});
      });
    }catch(e){}
    return out;
  });
}

// Per seat: this leg's visits, its average, and the running 3-dart average after each round of the match.
export function trends(state,done=[]){
  const n=state.players.length, legs=matchVisits(state,done);
  const seats=state.players.map(()=>({leg:[],legPts:0,legDarts:0,run:[],pts:0,darts:0}));
  let offset=0; const breaks=[];
  legs.forEach((leg,j)=>{
    const last=j===legs.length-1;
    if(j>0) breaks.push(offset);
    for(const v of leg){
      const t=seats[v.seat];
      t.pts+=v.pts; t.darts+=v.darts;
      t.run.push([offset+v.round,t.pts/t.darts*3]);
      if(last){t.leg.push(v); t.legPts+=v.pts; t.legDarts+=v.darts;}
    }
    offset+=Math.ceil(leg.length/n)||(last?0:1);
  });
  return {seats,breaks,rounds:Math.max(offset,1)};
}

/* ---------- Charts ----------
   Drawn at the container's real size (w×h), so text and markers keep their pixel size.
   series: [{seat, label, pts:[[x,y]...], hollow?:Set of indexes}]. Lines take each seat's colour class. */
function chart({w,h,series,xMax,yMax,yTicks,breaks=[],xLabel,fmt=v=>Math.round(v),dots=true}){
  w=Math.max(160,Math.round(w)); h=Math.max(80,Math.round(h));
  const L=38,R=series.length<=4?46:12,T=10,B=22, pw=w-L-R, ph=h-T-B;
  const X=x=>L+(xMax<=1?pw/2:x*pw/(xMax-1)), Y=y=>T+ph-Math.min(y,yMax)/yMax*ph;
  let g='';
  for(const t of yTicks) g+=`<line class="grid" x1="${L}" x2="${L+pw}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text class="yl" x="${L-6}" y="${(Y(t)+4).toFixed(1)}">${t}</text>`;
  for(const b of breaks) g+=`<line class="brk" x1="${X(b-.5).toFixed(1)}" x2="${X(b-.5).toFixed(1)}" y1="${T}" y2="${T+ph}"/>`;
  g+=`<text class="xl" x="${L+pw/2}" y="${h-4}">${esc(xLabel)}</text>`;
  let marks='', labels=''; const tags=[];
  series.forEach(s=>{
    if(!s.pts.length) return;
    const pts=s.pts.map(([x,y])=>`${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
    marks+=`<g class="s${s.seat}">${pts.length>1?`<polyline class="ln" points="${pts.join(' ')}"/>`:''}`;
    if(dots) s.pts.forEach(([x,y],i)=>{marks+=`<circle class="${s.hollow&&s.hollow.has(i)?'pt hollow':'pt'}" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.5"/>`;});
    else {const [x,y]=s.pts.at(-1); marks+=`<circle class="pt" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.5"/>`;}
    marks+='</g>';
    if(R>12){const [x,y]=s.pts.at(-1); tags.push({x:X(x)+9,y:Y(y)+4,t:fmt(y)});}
  });
  // Direct labels on the last points, nudged apart so close values don't print over each other.
  tags.sort((a,b)=>a.y-b.y);
  // The same value at the same height only needs saying once.
  for(let i=tags.length-1;i>0;i--) if(tags[i].t===tags[i-1].t&&tags[i].y-tags[i-1].y<14) tags.splice(i,1);
  for(let i=1;i<tags.length;i++) tags[i].y=Math.max(tags[i].y,tags[i-1].y+14);
  for(let i=tags.length-1;i>=0;i--){const lim=i===tags.length-1?T+ph+4:tags[i+1].y-14; if(tags[i].y>lim) tags[i].y=lim;}
  for(const g of tags) labels+=`<text class="dl" x="${g.x.toFixed(1)}" y="${g.y.toFixed(1)}">${esc(g.t)}</text>`;
  return `<svg class="tchart" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${g}${marks}${labels}</svg>`;
}

const legend=state=>`<div class="tlegend">${state.players.map((p,i)=>`<span class="s${i}"><i></i>${esc(p.name)}</span>`).join('')}</div>`;

// sizes: {score:{w,h}, avg:{w,h}} for the two charts, as laid out on screen.
export function trendsHtml(state,done,sizes){
  const t=trends(state,done), seats=t.seats;
  const legRounds=Math.max(1,...seats.map(s=>s.leg.length));
  const scoreSeries=seats.map((s,i)=>({seat:i,pts:s.leg.map((v,k)=>[k,v.pts]),hollow:new Set(s.leg.flatMap((v,k)=>v.bust?[k]:[]))}));
  const top=Math.max(0,...seats.flatMap(s=>s.run.map(r=>r[1])));
  const yMax=Math.max(60,Math.ceil((top+5)/20)*20);
  const avgSeries=seats.map((s,i)=>({seat:i,pts:s.run}));
  const ticks=[];for(let v=0;v<=yMax;v+=yMax>120?40:20) ticks.push(v);
  return `<figure class="tpanel"><figcaption>Scores this leg${legend(state)}</figcaption>
      <div class="tplot" data-plot="score">${chart({...sizes.score,series:scoreSeries,xMax:legRounds,yMax:180,yTicks:[0,60,100,140,180],xLabel:'Visit',fmt:v=>v})}</div></figure>
    <figure class="tpanel"><figcaption>3-dart average, whole match</figcaption>
      <div class="tplot" data-plot="avg">${chart({...sizes.avg,series:avgSeries,xMax:t.rounds,yMax,yTicks:ticks,breaks:t.breaks,xLabel:t.breaks.length?'Round · dashed lines start a new leg':'Round',fmt:v=>v.toFixed(1),dots:false})}</div></figure>
    <div class="tpanel ttable">${matchTable(state,seats)}</div>`;
}

function matchTable(state,seats){
  const legs=state.config.legsToWin>1;
  return `<span class="tcap">Match stats</span><div class="tbody"><table class="r${state.players.length+1}"><thead><tr><th>Player</th>${legs?'<th>Legs</th>':''}<th>Avg</th><th>Leg avg</th><th>Best</th><th>100+</th><th>140+</th><th>180</th><th>Top out</th></tr></thead><tbody>
    ${state.players.map((p,i)=>{const s=seats[i];
      return `<tr class="s${i}"><td><i class="sw"></i>${esc(p.name)}</td>${legs?`<td>${esc(p.legs)}</td>`:''}<td>${esc(avg(p.st))}</td><td>${s.legDarts?esc((s.legPts/s.legDarts*3).toFixed(1)):'–'}</td><td>${esc(p.st.hi||'–')}</td><td>${esc(p.st.t100)}</td><td>${esc(p.st.t140)}</td><td>${esc(p.st.t180)}</td><td>${p.st.hiOut?esc(p.st.hiOut):'–'}</td></tr>`;}).join('')}
  </tbody></table></div>`;
}

/* ---------- Player boxes ---------- */
// Always a column of its own, so the list never moves: routes when there are any, otherwise why not.
function checkoutCol(cfg,p,rem,left,active){
  const cap=active&&left<3?`With ${left} dart${left>1?'s':''} left`:cfg.doubleOut?'Checkout':'Checkout, straight out';
  if(!p.opened) return `<div class="bp-co"><span class="cap">${cap}</span><p class="none">Needs a double to start</p></div>`;
  const routes=checkouts(rem,left,4,cfg.doubleOut), max=cfg.doubleOut?170:180;
  if(!routes.length) return `<div class="bp-co"><span class="cap">${cap}</span><p class="none">${rem>max?'Not on a finish yet':left<3?`Not out with ${left} dart${left>1?'s':''}`:`No finish on ${esc(rem)}`}</p></div>`;
  return `<div class="bp-co"><span class="cap">${cap}</span>
    <ol>${routes.map((r,k)=>`<li class="n${r.length}${k?'':' best'}">${r.map(x=>`<b class="${chipClass(x)}">${esc(x)}</b>`).join('')}</li>`).join('')}</ol></div>`;
}

export function playerBoxes(game,seats){
  const s=game.state, cfg=s.config;
  return s.players.map((p,i)=>{
    const active=i===s.current&&!game.over;
    let rem=p.remaining,left=3;
    if(active&&s.mode==='darts'&&s.turn.length){const r=game.turnEval(); if(!r.bust) rem=r.rem; left=3-s.turn.length;}
    const t=seats[i], legs=cfg.legsToWin>1?`<span class="legs" aria-label="${esc(p.legs)} legs won">${Array.from({length:cfg.legsToWin},(_,k)=>`<i class="${k<p.legs?'won':''}"></i>`).join('')}</span>`:'';
    // screen.js drops the oldest ones that don't fit, so the latest always shows.
    const recent=t.leg.slice(-30);
    return `<section class="bp s${i}${active?' is-active':''}"><div class="bp-in">
      <div class="bp-head"><i class="sw"></i><span class="bp-name">${esc(p.name)}</span>${legs}${active?'<span class="throwing">To throw</span>':''}</div>
      <div class="bp-score"><div class="bp-rem">${esc(rem)}</div>${active&&s.mode==='darts'?`<div class="bp-turn">${slots(s.turn)}</div>`:''}</div>
      ${checkoutCol(cfg,p,rem,left,active)}
      <div class="bp-stats">
        <div><b>${esc(avg(p.st))}</b><span>Avg</span></div>
        <div><b>${t.legDarts?esc((t.legPts/t.legDarts*3).toFixed(1)):'–'}</b><span>Leg avg</span></div>
        <div><b>${p.last==null?'–':esc(p.last)}</b><span>Last</span></div>
        <div><b>${esc(t.legDarts)}</b><span>Darts</span></div>
      </div>
      <div class="bp-visits">${recent.length?recent.map(v=>`<b class="${v.bust?'bust':''}">${v.bust?'Bust':esc(v.pts)}</b>`).join(''):'<span>No visits this leg</span>'}</div>
    </div></section>`;
  }).join('');
}

/* ---------- The whole screen ---------- */
// view: what the scorer tab sent (or the saved game): {game:Game|null, setup, pending, buffer, msg, phones}.
export function screenHtml(view,sizes){
  const game=view.game;
  if(!game) return `<div class="bs-empty"><h1>Big screen</h1><p>Start a game in the scorer tab and it shows up here.</p>${phonesCard(view.phones)}</div>`;
  const s=game.state, cfg=s.config, t=trends(s,game.done), pair=!!(view.phones&&!view.phones.n);
  const rules=[cfg.doubleIn?'Double in':null,cfg.doubleOut?'double out':'straight out'].filter(Boolean).join(', ');
  const head=`<header class="bs-head"><span class="fmt">${esc(cfg.start)}</span>
    <span class="bs-rules"><b>${esc(rules.charAt(0).toUpperCase()+rules.slice(1))}</b> · ${cfg.legsToWin>1?`First to ${esc(cfg.legsToWin)} legs · Leg ${esc(s.leg)}`:'Single leg'}</span>
    <span class="spacer"></span>${view.phones?`<span class="bs-code">Keypad code <b>${esc(view.phones.code)}</b></span>`:''}</header>`;
  return `<div class="bs">${head}
    <div class="bs-players" data-n="${s.players.length}">${playerBoxes(game,t.seats)}</div>
    <footer class="bs-trends${pair?' pairing':''}">${trendsHtml(s,game.done,sizes)}${pair?phonesCard(view.phones):''}</footer>
    ${overlays(view,game)}</div>`;
}

// Until the first phone joins, the code to join with. Once one has, the header keeps just the code.
function phonesCard(ph){
  if(!ph||!ph.url) return '';
  return `<div class="bs-pair"><div class="qrbox">${qrSvg(ph.url)}</div><div><span>Scan to enter scores, or type the code</span><b>${esc(ph.code)}</b></div></div>`;
}

function overlays(view,game){
  const s=game.state; let h='', banners='';
  if(view.setup) h+=`<div class="bs-over"><div class="bs-card"><h2>New game</h2><p>A new game is being set up on the scorer.</p></div></div>`;
  else if(s.matchWinner!=null||s.legWinner!=null){
    const match=s.matchWinner!=null, w=s.players[match?s.matchWinner:s.legWinner], lc=s.lastCheckout;
    const title=match?`${esc(w.name)} wins${s.config.legsToWin>1?' the match':''}`:`Leg ${esc(s.leg)} to ${esc(w.name)}`;
    h+=`<div class="bs-over"><div class="bs-card"><h2>${title}</h2>${lc?`<p>Checked out ${esc(lc.pts)} with ${esc(lc.darts)} dart${lc.darts>1?'s':''}.</p>`:''}${statsTable(game)}</div></div>`;
  }
  else if(view.pending) banners+=`<div class="bs-banner">Checkout on ${esc(view.pending.v)}?</div>`;
  if(view.msg&&typeof view.msg.t==='string') banners+=`<div class="bs-banner ${view.msg.kind==='good'||view.msg.kind==='bad'?view.msg.kind:''}">${esc(view.msg.t)}</div>`;
  if(view.buffer&&!view.setup&&!game.over) h+=`<div class="bs-typing">${entryHtml(game,String(view.buffer).slice(0,3))}</div>`;
  if(banners) h+=`<div class="bs-banners" role="status">${banners}</div>`;
  return h;
}
