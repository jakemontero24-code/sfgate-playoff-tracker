(function(){
const {D,NM,when,rec,recOf,scenarioLines}=window.U;const A=D.A;const S=D.SFWEEK;
// ---------- this week ----------
(function(){const sec=document.getElementById('this-week');if(!sec)return;
  const h=document.getElementById('tw-h'),sd=document.getElementById('tw-sd'),body=document.getElementById('tw-body');
  const divShort=D.DIVA;
  if(!S){h.textContent='The regular season is over';sd.textContent='';body.innerHTML='';return;}
  const st=S.status;const goal=st.berth==='open'?'berth':st.div==='open'?'div':st.bye==='open'?'bye':null;
  const gName={berth:'a playoff spot',div:'the '+divShort,bye:'the No. 1 seed'};
  if(!goal){h.textContent=`The ${NM[A]} have locked up the No. 1 seed`;sd.textContent='';body.innerHTML='';return;}
  h.textContent=`Can the ${NM[A]} clinch ${gName[goal]} this week?`;
  const lines=scenarioLines(A).clinch;
  const already=[];if(st.berth==='clinched')already.push('a playoff spot');if(st.div==='clinched')already.push('the '+divShort+' title');
  // Ties: the model leaves them out, so check by hand whether a tie between two rivals opens a No. 1 seed path.
  const tieTxt=(function(){if(goal!=='bye'||!D.TABLE||!D.GAMES)return '';const NFC=new Set(D.TABLE.map(r=>r.t));const wk=D.META.nextWeek;
    const R={};NFC.forEach(t=>R[t]={w:0,l:0,t:0,left:[]});
    D.GAMES.forEach(g=>{const [w,a,h,as,hs,fin]=g;[a,h].forEach(t=>{if(!R[t])return;if(fin){if(as===hs)R[t].t++;else if((t===a)===(as>hs))R[t].w++;else R[t].l++;}else R[t].left.push(g);});});
    const mine=R[A].left.find(g=>g[0]===wk);if(!mine)return '';const opp=mine[1]===A?mine[2]:mine[1];
    const G=t=>R[t].w+R[t].l+R[t].t+R[t].left.length;
    const worstA=(R[A].w+1+0.5*R[A].t)/G(A);
    const out=[];
    D.GAMES.filter(g=>g[0]===wk&&!g[5]&&NFC.has(g[1])&&NFC.has(g[2])&&g[1]!==A&&g[2]!==A).forEach(g=>{
      const ok=[...NFC].filter(t=>t!==A).every(t=>{const r=R[t];const tied=t===g[1]||t===g[2];const best=(r.w+r.left.length-(tied?1:0)+0.5*(r.t+(tied?1:0)))/G(t);return worstA>best;});
      if(ok)out.push({x:g[1],y:g[2]});});
    if(!out.length)return '';
    const pair=out.map(o=>`the ${NM[o.x]} and ${NM[o.y]} tie`).join(' or ');
    return {pair,opp};})();
  const tieLine=tieTxt?`They can clinch the No. 1 seed if they beat the ${NM[tieTxt.opp]} and ${tieTxt.pair}. That’s their only path this week.`:'';
  sd.innerHTML=(already.length?`The ${NM[A]} (${recOf[A]}) have already clinched ${already.join(' and ')}. `:`The ${NM[A]} are ${recOf[A]}. `)+(lines.length?lines.map(l=>l.replace(/^<b>.*?<\/b> /,'They ')).join(' ')+(tieTxt?` They can also clinch the No. 1 seed if they beat the ${NM[tieTxt.opp]} and ${tieTxt.pair}.`:''):(tieLine||`They can’t clinch anything new this week.`));
  if(!S.cells){const tw=(D.GAMES||[]).find(g=>g[0]===D.META.nextWeek&&!g[5]&&(g[1]===A||g[2]===A));const ng=tw?{away:tw[1],home:tw[2],d:tw[6]}:S.next;body.innerHTML=ng?`<p class="small">Next game: ${NM[ng.away]} at ${NM[ng.home]}, ${when(ng.d)}</p>`:'';return;}
  const gs=S.games;const tp=gs.map(()=>null);
  const nextTxt=S.next?`Next: Week ${S.next.w} ${S.next.away===A?'at the '+NM[S.next.home]:'vs. the '+NM[S.next.away]}, ${when(S.next.d).split(' · ')[0]}`:'';
  const clinchable=new Set();Object.values(S.cells).forEach(c=>['berth','div','bye'].forEach(g=>{if(st[g]==='open'&&c[g]==='yes')clinchable.add(g);}));
  const GN={berth:'Playoff spot',div:divShort+' title',bye:'No. 1 seed'};
  function lab(k){const c=S.cells[k];const got=['berth','div','bye'].filter(g=>st[g]==='open'&&c[g]==='yes');
    if(!got.length)return {c:'no',big:'NOT YET',s:nextTxt};
    let s=got.map(g=>GN[g]).join(' + ');const miss=[...clinchable].filter(g=>!got.includes(g));
    if(miss.length)s+=` (${miss.map(g=>GN[g].replace(' title','')).join(', ')} still open)`;
    return {c:miss.length?'yes2':'yes',big:'CLINCHED',s};}
  const label=(g,s)=>{const t=s==='home'?g.home:g.away;return `${NM[t]} win`;};
  body.innerHTML=`<div class="tw-step">Pick the winners</div><div id="tw-games"></div><div class="tw-step">What it means for the ${NM[A]}</div><div class="tw-result" id="tw-result"></div><div class="tw-step">All ${gs.length===1?'two':'four'} possibilities</div><div class="tw-grid" id="tw-grid"></div><p class="small">Ties not included; no other Week ${D.WEEK.week} game changes the result. <button class="tw-reset" id="tw-reset">Clear picks</button></p>`;
  function draw(){
    document.getElementById('tw-games').innerHTML=gs.map((g,i)=>`<div class="tw-game"><div class="tw-gl">${NM[g.away]} at ${NM[g.home]} · ${when(g.d)}</div><div class="tw-btns">${['away','home'].map(s=>{const t=g[s];const c=['tw-pick'];if(tp[i]===s)c.push('on');if(tp[i]&&tp[i]!==s)c.push('off');if(t===A)c.push('sf');return `<button class="${c.join(' ')}" data-i="${i}" data-s="${s}">${label(g,s)}</button>`}).join('')}</div></div>`).join('');
    const r=document.getElementById('tw-result');const set=(c,big,s)=>{r.className='tw-result '+c;r.innerHTML=`<div class="tw-big">${big}</div><div class="tw-s">${s}</div>`;};
    const keys=Object.keys(S.cells);const match=keys.filter(k=>k.split('|').every((s,i)=>!tp[i]||tp[i]===s));
    if(match.length===1){const L=lab(match[0]);set(L.c,L.big,L.s);}
    else{const Ls=match.map(lab);if(Ls.every(L=>L.big==='CLINCHED'&&L.s===Ls[0].s))set('yes','CLINCHED',Ls[0].s+', no matter what else happens');else{r.className='tw-result';r.innerHTML=`<div class="tw-big" style="font-size:22px">Pick a winner above</div><div class="tw-s">${lines.length?lines[0].replace(/^<b>.*?<\/b> /,`${NM[A]} `):''}</div>`;}}
    const grid=document.getElementById('tw-grid');
    if(gs.length===1){grid.className='tw-grid one';grid.innerHTML=['away','home'].map(s=>{const L=lab(s);return `<button class="tw-cell ${L.c}${tp[0]===s?' sel':''}" data-k="${s}"><b>${L.big}</b><span>${label(gs[0],s)}</span><span>${L.s}</span></button>`}).join('');return;}
    const rs=gs[0].home===A?['home','away']:['away','home'],cs=['away','home'];
    let h='<div></div>'+cs.map(c=>`<div class="tw-ch">${label(gs[1],c).replace(' win',' beat '+NM[c==='home'?gs[1].away:gs[1].home])}</div>`).join('');
    for(const r1 of rs){h+=`<div class="tw-rh">${label(gs[0],r1).replace(' win',' beat '+NM[r1==='home'?gs[0].away:gs[0].home])}</div>`;for(const c1 of cs){const L=lab(r1+'|'+c1);const sel=(!tp[0]||tp[0]===r1)&&(!tp[1]||tp[1]===c1)&&(tp[0]||tp[1]);h+=`<button class="tw-cell ${L.c}${sel?' sel':''}" data-k="${r1}|${c1}"><b>${L.big}</b><span>${L.s.replace('Next: ','Next: ')}</span></button>`;}}
    grid.className='tw-grid'+(tp.some(x=>x)?'':' none');grid.innerHTML=h;}
  document.addEventListener('click',e=>{const b=e.target.closest('.tw-pick');if(b){const i=+b.dataset.i;tp[i]=tp[i]===b.dataset.s?null:b.dataset.s;draw();return;}const c=e.target.closest('.tw-cell');if(c){c.dataset.k.split('|').forEach((s,i)=>tp[i]=s);draw();}if(e.target.closest('#tw-reset')){tp.fill(null);draw();}});
  draw();
})();
// ---------- rival cards ----------
(function(){const el=document.getElementById('cards');if(!el)return;
  const names=D.CARDS.map(c=>c.name);
  document.getElementById('others-h').textContent=`Could the ${names.length>1?names.slice(0,-1).join(', ')+' or '+names.slice(-1):names[0]} take the No. 1 seed instead?`;
  document.getElementById('others-sd').textContent=`These are the teams most likely to pass the ${NM[A]} (${recOf[A]}) for the NFC’s No. 1 seed, which comes with the conference’s only first-round bye. Here’s what each one needs.`;
  el.innerHTML=D.CARDS.map(c=>`<div class="ct"><h3><span class="sw" style="background:${c.color}"></span>${c.name} (${c.rec})</h3><p class="sched">${c.left.length?'Left: '+c.left.join(', '):'Season complete'}</p><ul>${c.bullets.map(b=>`<li><b>${b.label}:</b> ${b.text}</li>`).join('')}</ul></div>`).join('');
})();
})();
