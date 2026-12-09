// Shared helpers for both pages.
(function(){
const D=window.DATA;
const NM={};for(const t in NAMES)NM[t]=NAMES[t][0];
const MONTHS=['Jan.','Feb.','March','April','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
const DAYS=['Sun.','Mon.','Tue.','Wed.','Thu.','Fri.','Sat.'];
function pt(iso){return new Date(new Date(iso+':00Z').toLocaleString('en-US',{timeZone:'America/Los_Angeles'}));}
function when(iso,br){if(/T05:00/.test(iso))return 'Date TBD';const d=pt(iso);let h=d.getHours(),m=d.getMinutes(),ap=h>=12?'p.m.':'a.m.';h=h%12||12;return `${DAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${d.getDate()}${br?'<br>':' · '}${h}${m?':'+String(m).padStart(2,'0'):''} ${ap}`;}
function lighten(hex,f){const n=parseInt(hex.slice(1),16);const r=n>>16,g=(n>>8)&255,b=n&255;const L=c=>Math.round(c+(255-c)*f);return '#'+[L(r),L(g),L(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
const rec=w=>w+'-'+(17-w);
const lst=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.slice(-1);
const recOf={};(function(){const s=NFLSeed.seed(D.GAMES.map(r=>({w:r[0],away:r[1],home:r[2],a:r[3],h:r[4],final:!!r[5],d:r[6]})),{});for(const t in s.rec){const r=s.rec[t];recOf[t]=r.w+'-'+r.l+(r.t?'-'+r.t:'');}})();
// Scenario sentences
function lit(l,team){if(l.win===team)return `a win over the ${NM[l.lose]}`;if(l.lose===team)return `a loss to the ${NM[l.win]}`;return `a ${NM[l.win]} win over the ${NM[l.lose]}`;}
const same=(a,b)=>a.g===b.g&&a.win===b.win;
function part(ls,team){if(!ls.length)return '';const own=ls.filter(l=>l.win===team||l.lose===team),oth=ls.filter(l=>l.win!==team&&l.lose!==team);
  const bits=own.map(l=>lit(l,team));if(oth.length===1)bits.push(lit(oth[0],team));else if(oth.length>1)bits.push('wins by the '+lst(oth.map(l=>NM[l.win])));return bits.join(' and ');}
function impText(imps,team){
  const common=imps[0].filter(l=>imps.every(im=>im.some(x=>same(x,l))));
  const rest=imps.map(im=>im.filter(l=>!common.some(c=>same(c,l)))).filter(r=>r.length);
  const head=part(common,team);
  if(!rest.length)return head;
  let alts=rest.map(r=>part(r,team));
  const allWins=alts.length>1&&alts.every(a=>a.startsWith('wins by the '));
  if(allWins)alts=alts.map((a,i)=>i?a.replace('wins by ',''):a);
  const altTxt=alts.length===1?alts[0]:alts.slice(0,-1).join(', ')+(allWins?',':'')+' <b>or</b> '+alts.slice(-1);
  if(!head)return altTxt;
  return head+(alts.length>1?', plus '+(allWins?'':'either '):' and ')+altTxt;}
const goalTxt=(g,team)=>g==='berth'?'a playoff spot':g==='div'?'the '+NFLSeed.DIV_OF[team]:'the No. 1 seed';
const elimTxt=(g,team)=>g==='berth'?'eliminated from the playoffs':'eliminated from the '+NFLSeed.DIV_OF[team]+' race';
function scenarioLines(team){const w=D.WEEK&&D.WEEK.teams[team];if(!w)return {clinch:[],elim:[]};const c=[],e=[];
  for(const g of ['berth','div','bye']){const r=w[g];if(r.clinch&&r.clinch.length)c.push(`<b>${NM[team]} (${recOf[team]})</b> clinch ${goalTxt(g,team)} with ${impText(r.clinch,team)}.`);
    if(r.elim&&r.elim.length)e.push(`<b>${NM[team]} (${recOf[team]})</b> are ${elimTxt(g,team)} with ${impText(r.elim,team)}.`);}
  return {clinch:c,elim:e};}
function post(){try{parent.postMessage({type:'sfgate-embed-height',height:document.documentElement.scrollHeight},'*')}catch(e){}}
new ResizeObserver(post).observe(document.body);window.addEventListener('load',post);document.addEventListener('click',()=>setTimeout(post,60));setInterval(post,1000);
document.addEventListener('DOMContentLoaded',()=>{const s=document.getElementById('stamp');if(s)s.textContent=D.META.stamp;});
window.U={D,NM,MONTHS,DAYS,pt,when,lighten,rec,lst,recOf,impText,scenarioLines,goalTxt,elimTxt};
})();
