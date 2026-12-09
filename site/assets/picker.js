(function(){
if(!document.getElementById('picker'))return;
const META=window.DATA.META;META.version=META.built;const games=window.DATA.GAMES.map(r=>({w:r[0],away:r[1],home:r[2],a:r[3],h:r[4],final:!!r[5],d:r[6]}));
const qs=new URLSearchParams(location.search);
let TEAM=(qs.get('team')||'').toUpperCase();
try{if(!NFLSeed.NFC.includes(TEAM))TEAM=localStorage.getItem('nfc-scen-team')||'SF';}catch(e){if(!NFLSeed.NFC.includes(TEAM))TEAM='SF';}
if(!NFLSeed.NFC.includes(TEAM))TEAM='SF';
const DIVNAME=t=>NFLSeed.DIV_OF[t];
const TN=t=>NAMES[t][0];
let picks={};
try{const s=JSON.parse(localStorage.getItem('nfc-scen-'+META.version)||'null');if(s)picks=s;}catch(e){}
const save=()=>{try{localStorage.setItem('nfc-scen-'+META.version,JSON.stringify(picks))}catch(e){}};

const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const DAYS=['Sun.','Mon.','Tue.','Wed.','Thu.','Fri.','Sat.'];
function when(iso){
  if(/T05:00/.test(iso))return 'Date TBD';
  const d=new Date(iso+':00Z');
  const pt=new Date(d.toLocaleString('en-US',{timeZone:'America/Los_Angeles'}));
  let h=pt.getHours(),m=pt.getMinutes(),ap=h>=12?'p.m.':'a.m.';h=h%12||12;
  return `${DAYS[pt.getDay()]} ${MONTHS[pt.getMonth()]} ${pt.getDate()}<br>${h}${m?':'+String(m).padStart(2,'0'):''} ${ap}`;
}
function wkLabel(w){const gs=games.filter(g=>g.w===w&&!/T05:00/.test(g.d));if(!gs.length)return '';
  const ds=gs.map(g=>new Date(new Date(g.d+':00Z').toLocaleString('en-US',{timeZone:'America/Los_Angeles'})));
  const a=new Date(Math.min(...ds)),b=new Date(Math.max(...ds));
  return a.getMonth()===b.getMonth()?`${MONTHS[a.getMonth()]} ${a.getDate()}–${b.getDate()}`:`${MONTHS[a.getMonth()]} ${a.getDate()}–${MONTHS[b.getMonth()]} ${b.getDate()}`;}

function teamBtn(i,side){
  const g=games[i],t=g[side],p=picks[i];
  const cls=['pick',side];if(p===side)cls.push('on');if(p&&p!==side)cls.push('off');if(t===TEAM)cls.push('me');
  const dot=`<span class="dot" style="background:${NAMES[t][1]}"></span>`;
  const label=`<span class="nm"><span class="full">${CITY[t]==='San Francisco'?'49ers':NAMES[t][0]}</span><span class="ab">${NAMES[t][0]}</span></span>`;
  return `<button class="${cls.join(' ')}" data-i="${i}" data-s="${side}" aria-pressed="${p===side}">${side==='away'?label+dot:dot+label}</button>`;
}
function renderGames(){
  const open=games.map((g,i)=>i).filter(i=>!games[i].final);
  const focus=open.filter(i=>games[i].away===TEAM||games[i].home===TEAM);
  const nfc=new Set(NFLSeed.NFC);
  const rest=open.filter(i=>!focus.includes(i)&&(nfc.has(games[i].away)||nfc.has(games[i].home)));
  const draw=list=>{let h='',lw=0;
    for(const i of list){const g=games[i];
      if(g.w!==lw){h+=`<div class="wk">Week ${g.w}<span>${wkLabel(g.w)}</span></div>`;lw=g.w;}
      const me=g.away===TEAM||g.home===TEAM;
      h+=`<div class="game${me?' meg':''}" style="--me:${NAMES[TEAM][1]}">${teamBtn(i,'away')}<div class="mid">${when(g.d)}<br>at</div>${teamBtn(i,'home')}</div>`;}
    return h;};
  document.getElementById('glabel1').textContent=TN(TEAM)+' games';document.getElementById('games').innerHTML=draw(focus)||'<p class="small">No games left.</p>';
  document.getElementById('games2').innerHTML=draw(rest);
}
const fmt=r=>`${r.w}-${r.l}${r.t?'-'+r.t:''}`;
function renderRace(){
  const S0=NFLSeed.seed(games,{}),S=NFLSeed.seed(games,picks);const now=S0.rec, withP=S.rec;
  const left={};games.forEach((g,i)=>{if(!g.final&&!(i in picks)){left[g.away]=(left[g.away]||0)+1;left[g.home]=(left[g.home]||0)+1;}});
  document.getElementById('race').innerHTML=S.seeds.map((t,k)=>{
    const r=withP[t],l=left[t]||0;
    return `<tr class="${t===TEAM?'me':''}${k===6?' cut':''}"><td class="r sd">${k<7?k+1:''}</td><td><span class="dot" style="background:${NAMES[t][1]}"></span>${TN(t)}</td><td class="r">${fmt(now[t])}</td><td class="r">${fmt(r)}</td><td class="r">${l||'—'}</td></tr>`;}).join('');
}

const ord=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:(n%10<4?n%10:0)]);
function setCard(id,state,val,sub){const c=document.getElementById(id);c.className='card '+state;c.querySelector('.val').textContent=val;c.querySelector('.sub').textContent=sub;}
let timer=null;
function compute(){
  document.getElementById('calc').textContent='Calculating…';
  clearTimeout(timer);
  timer=setTimeout(()=>{
    const b=NFLBounds.bounds(games,picks,TEAM,{cap:13,variants:2});
    const nLeft=games.filter((g,i)=>!g.final&&!(i in picks)).length;
    const qual=nLeft?'regardless of other results':'';
    if(b.worst<=7)setCard('c-berth','ok','Clinched',qual?'Makes the playoffs '+qual:'Makes the playoffs');
    else if(b.best>7)setCard('c-berth','no','Eliminated','Out of the playoffs');
    else setCard('c-berth','open','Still open','Depends on other results');
    if(b.worst<=4)setCard('c-div','ok','Clinched',qual?'Wins the '+DIVNAME(TEAM).replace('NFC ','')+' '+qual:'Wins the '+DIVNAME(TEAM).replace('NFC ',''));
    else if(b.best>=5)setCard('c-div','no','Eliminated','Can’t win the division');
    else setCard('c-div','open','Still open','Depends on other results');
    if(b.worst===1)setCard('c-one','ok','Clinched','First-round bye, home field');
    else if(b.best>1)setCard('c-one','no','Eliminated','Best possible: No. '+b.best+' seed');
    else setCard('c-one','open','Still open','Depends on other results');
    document.getElementById('seedline').innerHTML = b.best===b.worst
      ? `With your picks, the ${TN(TEAM)} are the NFC’s <b>No. ${b.best} seed</b>.`
      : (()=>{const ns=NFLSeed.seed(games,picks).seeds.indexOf(TEAM)+1;
          const nowTxt=ns<=7?`the NFC’s <b>No. ${ns} seed</b>`:`<b>out of the playoffs</b>`;
          const lead=Object.keys(picks).length?'With your picks and every other team’s record so far, the '+TN(TEAM)+' are':'If the season ended today, the '+TN(TEAM)+' would be';
          return `${lead} ${nowTxt}. Depending on the games you haven’t picked, they could finish anywhere from No. ${b.best} to ${b.worst>7?'out of the playoffs':'No. '+b.worst}.`;})();
    const NM={};for(const t in NAMES)NM[t]=NAMES[t][0];
    let why='';
    if(b.best===b.worst&&b.worstEx){
      const strip=t=>t.replace(/ \([^()]*\)\.$/,'.');
      const A=NFLSeed.explain(NFLSeed.seed(games,b.worstEx),TEAM,NM), B=NFLSeed.explain(NFLSeed.seed(games,b.bestEx||b.worstEx),TEAM,NM);
      const same=A.length===B.length&&A.every((x,k)=>x.text===B[k].text);
      const items=same?A:A.filter((x,k)=>B[k]&&strip(x.text)===strip(B[k].text)).map(x=>({...x,text:strip(x.text)+' Exact figures depend on games you haven’t picked.'}));
      const fin=items.map(x=>(nLeft&&/strength of (victory|schedule)/.test(x.text)&&!/Exact figures/.test(x.text))?{...x,text:strip(x.text).replace(/\.$/,'')+(/victory/.test(x.text)?'. That’s the combined record of the teams each club beat, so it depends on how those teams finish their seasons.':'. That’s the combined record of each club’s opponents, so it depends on how those teams finish their seasons.')}:x);
      items.length=0;items.push(...fin);
      if(items.length)why='<b>Tiebreaker</b>'+items.map(x=>'<p>'+x.text+'</p>').join('');
    } else if(b.worstEx&&b.bestEx){
      // seed still undecided: say what the deciding tie would come down to, if both extremes agree on it
      const A=NFLSeed.explain(NFLSeed.seed(games,b.worstEx),TEAM,NM), B=NFLSeed.explain(NFLSeed.seed(games,b.bestEx),TEAM,NM);
      const hits=A.filter(x=>B.some(y=>y.teams===x.teams&&y.reason===x.reason&&y.what===x.what&&y.won!==x.won));
      const note=r=>/victory/.test(r)?' (the combined record of the teams each club beat), so it depends on how those teams finish their seasons':/schedule/.test(r)?' (the combined record of each club’s opponents), so it depends on how those teams finish their seasons':', which depends on games you haven’t picked';
      const lst=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.slice(-1);
      const now=NFLSeed.seed(games,picks), nowSeed=now.seeds.indexOf(TEAM)+1, NOW=NFLSeed.explain(now,TEAM,NM);
      const ord=n=>'No. '+n;
      if(hits.length)why='<b>Tiebreaker</b>'+hits.map(x=>{
        const base=`With ${lst([NM[TEAM],...x.names.filter(n=>n!==NM[TEAM])].map(n=>'the '+n))} tied at ${x.rec}, the tiebreaker ${x.what} comes down to ${x.reason}.`;
        const cur=NOW.find(y=>y.teams===x.teams&&y.reason===x.reason);
        let today='';
        if(cur){const m=cur.text.match(/\(([^()]*)\)\.$/);const vals=m?` (${m[1]})`:'';
          const leader=cur.won?NM[TEAM]:cur.text.match(/The (.+?) (win|advance)/)[1];
          today=` <b>Right now, the ${leader} lead${vals}.</b> That can change: ${/victory/.test(x.reason)?'it’s the combined record of the teams each club beat, so it depends on how those teams finish their seasons':/schedule/.test(x.reason)?'it’s the combined record of each club’s opponents, so it depends on how those teams finish their seasons':'it depends on games you haven’t picked'}.`;}
        else today=` That depends on games you haven’t picked.`;
        return `<p>${base}${today}</p>`;}).join('');
    }
    const w=document.getElementById('why');w.innerHTML=why;w.style.display=why?'block':'none';
    document.getElementById('calc').textContent='';
  },30);
}
function update(){save();renderGames();renderRace();compute();}
document.addEventListener('click',e=>{
  const b=e.target.closest('#games .pick, #games2 .pick');if(!b)return;
  const i=+b.dataset.i,s=b.dataset.s;
  if(picks[i]===s)delete picks[i];else picks[i]=s;
  update();
});
function sfAll(win){games.forEach((g,i)=>{if(g.final)return;if(g.away===TEAM)picks[i]=win?'away':'home';if(g.home===TEAM)picks[i]=win?'home':'away';});update();}
document.getElementById('b-win').onclick=()=>sfAll(true);
document.getElementById('b-lose').onclick=()=>sfAll(false);
document.getElementById('b-clear').onclick=()=>{picks={};update();};

(function(){const sel=document.getElementById('team');
  const order=[...NFLSeed.NFC].sort((a,b)=>TN(a).localeCompare(TN(b)));
  sel.innerHTML=order.map(t=>`<option value="${t}"${t===TEAM?' selected':''}>${TN(t)}</option>`).join('');
  sel.onchange=()=>{TEAM=sel.value;try{localStorage.setItem('nfc-scen-team',TEAM)}catch(e){};setLabels();update();};
})();
function setLabels(){document.getElementById('divlbl').textContent=DIVNAME(TEAM)+' title';
  document.getElementById('b-win').textContent=TN(TEAM)+' win out';document.getElementById('b-lose').textContent=TN(TEAM)+' lose out';}
setLabels();

update();

})();
