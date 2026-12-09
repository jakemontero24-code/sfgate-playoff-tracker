(function(root){
const E=(typeof module!=='undefined')?require('./engine.js'):root.NFLSeed;
// games: array {away,home,a,h,final}; picks: idx->'away'|'home'; team: 'SF'
function bounds(games,picks,team,opts={}){
  const cap=opts.cap||14, samples=opts.samples||3000;
  const open=[];games.forEach((g,i)=>{if(!g.final&&!(i in picks))open.push(i)});
  const base=E.seed(games,picks).rec;
  const rem={};for(const i of open){const g=games[i];rem[g.away]=(rem[g.away]||0)+1;rem[g.home]=(rem[g.home]||0)+1;}
  const W=t=>base[t].w+0.5*base[t].t;
  const confTeams=E.NFC.filter(t=>t!==team);
  function run(mode){ // mode 'worst' or 'best'
    const tMin=W(team), tMax=W(team)+(rem[team]||0);
    const cont=new Set(mode==='worst'?confTeams.filter(t=>W(t)+(rem[t]||0)>=tMin):confTeams.filter(t=>W(t)+(rem[t]||0)>=tMax-0)); 
    const p0={...picks},cc=[],oth=[];
    for(const i of open){const g=games[i];
      if(g.away===team){p0[i]=mode==='worst'?'home':'away';continue}
      if(g.home===team){p0[i]=mode==='worst'?'away':'home';continue}
      const ac=cont.has(g.away),hc=cont.has(g.home);
      if(ac&&hc)cc.push(i);
      else if(ac||hc){const cSide=ac?'away':'home',o=ac?'home':'away';p0[i]=mode==='worst'?cSide:o;}
      else oth.push(i);}
    let bestSeed=mode==='worst'?0:99, ex=null;
    const N=cc.length<=cap?(1<<cc.length):samples;
    // strength-of-victory/schedule lever: push "other" games toward (best) or away from (worst) the teams the target beat/played
    const pw={...p0};cc.forEach(i=>pw[i]='home');oth.forEach(i=>pw[i]='home');
    const Tw=E.seed(games,pw).T, wt={};
    for(const o of Tw[team].beat)wt[o]=(wt[o]||0)+2; for(const o of Tw[team].opp)wt[o]=(wt[o]||0)+1;
    for(const c of cont){for(const o of Tw[c].beat)wt[o]=(wt[o]||0)-2; for(const o of Tw[c].opp)wt[o]=(wt[o]||0)-1;}
    const sgn=mode==='best'?1:-1;
    const nv=(opts.variants||2)+1;
    for(let v=0;v<nv;v++){
      for(const i of oth){const g=games[i];
        if(v===0){const dh=sgn*(wt[g.home]||0),da=sgn*(wt[g.away]||0);p0[i]=dh>=da?'home':'away';}
        else p0[i]=v===1?'home':(Math.random()<.5?'away':'home');}
      for(let m=0;m<N;m++){const p={...p0};
        if(cc.length<=cap)cc.forEach((i,k)=>p[i]=(m>>k)&1?'home':'away');else cc.forEach(i=>p[i]=Math.random()<.5?'away':'home');
        const s=E.seed(games,p);const k=s.seeds.indexOf(team)+1;
        if(mode==='worst'?k>bestSeed:k<bestSeed){bestSeed=k;ex=p;}
        if(mode==='worst'&&k>=16)break; if(mode==='best'&&k===1)break;}
      if(mode==='best'&&bestSeed===1)break;
    }
    return {seed:bestSeed,ex,cc:cc.length};
  }
  const w=run('worst'),b=run('best');
  return {worst:w.seed,best:b.seed,worstEx:w.ex,bestEx:b.ex,cc:[w.cc,b.cc]};
}
const api={bounds};
if(typeof module!=='undefined')module.exports=api;else root.NFLBounds=api;
})(this);
