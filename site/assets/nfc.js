(function(){
const {D,NM,rec,lighten,lst,recOf,scenarioLines}=window.U;
// ---------- No. 1 seed grid ----------
(function(){
  const box=document.getElementById('no1');if(!box)return;
  const G=D.GRID,T=G.T,COL={};T.forEach((t,i)=>COL[t]=[G.colors[i],'#fff',lighten(G.colors[i],.62),G.colors[i]]);
  const OTH=['#777','#fff','#ddd','#333'];
  const [A,B,C,Dd]=T;
  document.getElementById('no1-sd').innerHTML=`Find the ${NM[A]}’ final record (rows) and the ${NM[B]}’ (columns). Then set the ${NM[C]}’ and ${NM[Dd]}’ final records below, and the grid updates. It checks every way these four teams’ remaining games could go, including the games they play against each other, and applies the NFL’s tiebreakers. These are the four teams most likely to get the NFC’s only first-round bye. <b>Tap any square for the details.</b>`;
  const rg=i=>G.range[i];const mid=i=>Math.round((rg(i).lo+rg(i).hi)/2);
  const v={[C]:mid(2),[Dd]:mid(3)};
  const rowsR=[];for(let w=rg(0).hi;w>=Math.max(rg(0).lo,rg(0).hi-5);w--)rowsR.push(w);
  const colsR=[];for(let w=rg(1).hi;w>=Math.max(rg(1).lo,rg(1).hi-5);w--)colsR.push(w);
  let sel=[rowsR[Math.min(2,rowsR.length-1)],colsR[Math.min(1,colsR.length-1)]];
  const ctl=document.getElementById('n1ctl');
  ctl.innerHTML=[[C,2],[Dd,3]].map(([t,i])=>`<div class="n1row"><div class="nm"><span class="sw" style="background:${G.colors[i]}"></span>${NM[t]}<span class="now">now ${G.now[i]}</span></div><div class="stp"><button data-t="${t}" data-d="-1" aria-label="${NM[t]}: one fewer win">−</button><div class="rv" id="rv-${t}"></div><button data-t="${t}" data-d="1" aria-label="${NM[t]}: one more win">+</button></div></div>`).join('');
  const key=(a,b)=>[a,b,v[C],v[Dd]].join('|');
  function classify(d){if(!d)return null;const w=Object.entries(d[0]).sort((a,b)=>b[1]-a[1]);const [top,p]=w[0];
    if(p>=0.97)return {k:'solid',t:top,w};if(w.length>1&&w[0][1]+w[1][1]>=0.97&&w[1][1]>=0.2)return {k:'tie',t:top,t2:w[1][0],w};return {k:'likely',t:top,w};}
  function cell(a,b){const d=G.D[key(a,b)];const r=classify(d);const on=sel[0]===a&&sel[1]===b?' sel':'';
    if(!r)return `<td class="imp${on}"><button data-s="${a}" data-c="${b}">Can’t happen</button></td>`;const c=COL[r.t]||OTH;
    if(r.k==='solid')return `<td class="${on}"><button data-s="${a}" data-c="${b}" style="background:${c[0]};color:${c[1]}">${NM[r.t]}</button></td>`;
    if(r.k==='tie')return `<td class="${on}"><button data-s="${a}" data-c="${b}" style="background:#d4b46a;color:#111">${NM[r.t]} or ${NM[r.t2]}</button></td>`;
    return `<td class="${on}"><button data-s="${a}" data-c="${b}" style="background:${c[2]};color:${c[3]}">${NM[r.t]}*</button></td>`;}
  function draw(){
    for(const [t,i] of [[C,2],[Dd,3]]){document.getElementById('rv-'+t).textContent=rec(v[t]);ctl.querySelector(`button[data-t="${t}"][data-d="-1"]`).disabled=v[t]<=rg(i).lo;ctl.querySelector(`button[data-t="${t}"][data-d="1"]`).disabled=v[t]>=rg(i).hi;}
    let h=`<colgroup><col style="width:26px"><col class="rlc"></colgroup><thead><tr><th colspan="2"></th><th class="ax" colspan="${colsR.length}" style="border-bottom:2px solid ${G.colors[1]};padding-bottom:3px"><span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:${G.colors[1]};margin-right:5px"></span>${NM[B]}’ final record →</th></tr><tr><th colspan="2"></th>${colsR.map(c=>`<th>${rec(c)}</th>`).join('')}</tr></thead><tbody>`;
    rowsR.forEach((s,i)=>{h+=`<tr>${i===0?`<th class="axleft" rowspan="${rowsR.length}" style="border-right:4px solid ${G.colors[0]};width:22px"><span style="writing-mode:vertical-rl;color:${G.colors[0]};font-size:13px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap"><span style="display:inline-block;width:11px;height:11px;border-radius:2px;background:${G.colors[0]};margin-bottom:5px"></span>${NM[A]}' final record →</span></th>`:''}<th class="rl">${rec(s)}</th>${colsR.map(c=>cell(s,c)).join('')}</tr>`;});
    document.getElementById('g5').innerHTML=h+'</tbody>';detail();}
  function detail(){const [s,c]=sel;const d=G.D[key(s,c)];const out=document.getElementById('n1res');
    const head=`<div class="k">${NM[A]} ${rec(s)} · ${NM[B]} ${rec(c)} · ${NM[C]} ${rec(v[C])} · ${NM[Dd]} ${rec(v[Dd])}</div>`;
    if(!d){out.innerHTML=head+`<div class="big imp">These records can’t all happen</div><p>Some of these teams still play each other, so not every combination of records is possible.</p>`;return;}
    const r=classify(d);const big=r.k==='solid'?`The ${NM[r.t]} get the No. 1 seed`:r.k==='tie'?`The ${NM[r.t]} or the ${NM[r.t2]}`:`Most likely the ${NM[r.t]}`;
    const bars=r.k==='solid'?'':`<div class="bars">${r.w.filter(x=>x[1]>=0.005).map(([t,p])=>`<div class="br"><span class="bn">${NM[t]}</span><span class="bt"><span style="width:${Math.round(p*100)}%;background:${(COL[t]||OTH)[0]}"></span></span><span class="bp">${p<0.01?'<1':Math.round(p*100)}%</span></div>`).join('')}</div><p class="small" style="margin:0">Share of scenarios with these records in which each team gets the No. 1 seed.</p>`;
    const ex=d[1].map(([i,cn])=>`<p>${cn<97?`<b>In ${cn}% of these scenarios:</b> `:''}${G.TX[i]}</p>`).join('');
    let link='';const recs={[B]:c,[C]:v[C],[Dd]:v[Dd]};for(const x of [B,C,Dd]){const kk=x+'|'+s;if(recs[x]===s&&D.TBX[kk])link+=`<button class="tbopen" data-tbk="${kk}">How the ${NM[A]}-${NM[x]} tiebreaker works</button><br>`;}
    out.innerHTML=head+`<div class="big">${big}</div>${bars}${ex?'<div style="margin-top:8px">'+ex+'</div>':''}${link}`;}
  document.getElementById('g5leg').innerHTML=`<div>${T.map((t,i)=>`<i style="background:${G.colors[i]}${i?';margin-left:-3px':''}"></i>`).join('')}That team gets the No. 1 seed</div><div>${T.map((t,i)=>`<i style="background:${lighten(G.colors[i],.62)}${i?';margin-left:-3px':''}"></i>`).join('')}* Most likely that team; other results can change it</div><div><i style="background:#d4b46a"></i>Either team, depending on tiebreakers and other results</div><div><i style="background:#ebebeb"></i>These records can’t all happen</div>`;
  ctl.addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b||b.disabled)return;v[b.dataset.t]+=+b.dataset.d;draw();});
  document.getElementById('g5').addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;sel=[+b.dataset.s,+b.dataset.c];draw();});
  draw();
})();
// ---------- tiebreaker pop-up ----------
(function(){const m=document.getElementById('tbm');if(!m)return;
  function open(k){const d=D.TBX[k];if(!d)return;document.getElementById('tbt').textContent=d.t;document.getElementById('tbp').innerHTML=d.p.map(x=>'<p>'+x+'</p>').join('');document.getElementById('tbs').textContent=d.s;m.hidden=false;document.getElementById('tbx').focus();}
  const close=()=>{m.hidden=true;};
  document.addEventListener('click',e=>{const b=e.target.closest('.tbopen');if(b){open(b.dataset.tbk);return;}if(e.target===m||e.target.closest('#tbx'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});})();
// ---------- NFC table ----------
(function(){const tb=document.getElementById('nfc-body');if(!tb)return;
  const pc=(x,z)=>z?'0%':x>=1?'100%':x>=0.995?'&gt;99%':x<0.005?'&lt;1%':Math.round(x*100)+'%';
  const bar=(x,c,z)=>`<div class="pb"><i><span style="width:${z||x<0.005?0:Math.max(1,Math.round(x*100))}%;background:${c}"></span></i><em>${pc(x,z)}</em></div>`;
  tb.innerHTML=D.TABLE.map((r,k)=>`<tr${k===6?' class="cut"':''}><td class="sd">${r.seed||''}</td><td class="tm"><b>${NM[r.t]}</b><span>${r.div}</span></td><td class="rc">${r.rec}</td><td>${bar(r.po,'#111',r.zpo)}</td><td>${bar(r.dv,'#777',r.zdv)}</td><td>${bar(r.one,'#aa0000',r.zone)}</td></tr>`).join('');
  document.getElementById('nfc-n').textContent=D.SIMN.toLocaleString('en-US');
  const gl=D.META.gamesLeft;document.getElementById('nfc-left').textContent=gl?`with ${gl===1?'one game':(['','one','two','three','four','five','six','seven','eight','nine'][gl]||gl)+' games'} left`:'after the regular season';
})();
// ---------- this week's scenarios ----------
(function(){const el=document.getElementById('nfcweek-body');if(!el)return;
  if(!D.WEEK){el.innerHTML='<p>The regular season is over.</p>';return;}
  document.getElementById('nfcweek-when').textContent=`For Week ${D.WEEK.week} games${D.META.weekRange?', '+D.META.weekRange:''}. Ties aren’t included.`;
  const order=D.TABLE.map(r=>r.t);const C=[],Ee=[],clinched=[],out=[];
  for(const t of order){const s=scenarioLines(t);C.push(...s.clinch);Ee.push(...s.elim);const w=D.WEEK.teams[t];
    if(w.berth.status==='clinched')clinched.push(`${NM[t]}${w.div.status==='clinched'?` (${NFLSeed.DIV_OF[t]} title${w.bye.status==='clinched'?', No. 1 seed':''})`:''}`);
    if(w.berth.status==='out')out.push(NM[t]);}
  el.innerHTML=`<div class="ct"><h4>Clinching scenarios</h4>${C.length?'<ul>'+C.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p>No NFC team can clinch anything new this week.</p>'}</div>
  <div class="ct"><h4>Elimination scenarios</h4>${Ee.length?'<ul>'+Ee.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p>No NFC team can be eliminated this week.</p>'}</div>
  ${clinched.length||out.length?`<p class="small">${clinched.length?'<b>Already clinched a playoff spot:</b> '+lst(clinched)+'. ':''}${out.length?'<b>Already eliminated:</b> '+lst(out)+'.':''}</p>`:''}`;
})();
})();
