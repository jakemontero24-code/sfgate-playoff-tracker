// NFC seeding engine with NFL tiebreaking procedures.
// games: [{w, away, home, a, h, final}] ; picks: {gameIndex: 'away'|'home'} for unplayed games.
(function (root) {
  const DIVS = {
    'NFC East': ['DAL', 'NYG', 'PHI', 'WSH'],
    'NFC North': ['CHI', 'DET', 'GB', 'MIN'],
    'NFC South': ['ATL', 'CAR', 'NO', 'TB'],
    'NFC West': ['ARI', 'LAR', 'SF', 'SEA'],
    'AFC East': ['BUF', 'MIA', 'NE', 'NYJ'],
    'AFC North': ['BAL', 'CIN', 'CLE', 'PIT'],
    'AFC South': ['HOU', 'IND', 'JAX', 'TEN'],
    'AFC West': ['DEN', 'KC', 'LV', 'LAC'],
  };
  const DIV_OF = {}, CONF_OF = {};
  for (const [d, ts] of Object.entries(DIVS)) for (const t of ts) { DIV_OF[t] = d; CONF_OF[t] = d.slice(0, 3); }
  const NFC = Object.values(DIVS).slice(0, 4).flat();

  // Build list of decided results: {w, l, tie, a, b, pa, pb}
  function results(games, picks) {
    const out = [];
    games.forEach((g, i) => {
      if (g.final) {
        const sc=[[g.away,g.a,g.h],[g.home,g.h,g.a]];
        if (g.a > g.h) out.push({ win: g.away, lose: g.home, tie: false, pts: [[g.away, g.a - g.h], [g.home, g.h - g.a]], sc });
        else if (g.h > g.a) out.push({ win: g.home, lose: g.away, tie: false, pts: [[g.away, g.a - g.h], [g.home, g.h - g.a]], sc });
        else out.push({ win: g.away, lose: g.home, tie: true, pts: [[g.away, 0], [g.home, 0]], sc });
      } else {
        const p = picks[i];
        if (p === 'away') out.push({ win: g.away, lose: g.home, tie: false, pts: [] });
        else if (p === 'home') out.push({ win: g.home, lose: g.away, tie: false, pts: [] });
        else if (p === 'tie') out.push({ win: g.away, lose: g.home, tie: true, pts: [] });
      }
    });
    return out;
  }

  function buildTables(res) {
    const T = {};
    const blank = () => ({ w: 0, l: 0, t: 0 });
    for (const t of Object.keys(DIV_OF)) T[t] = { all: blank(), div: blank(), conf: blank(), vs: {}, beat: [], opp: [], net: 0, pf: 0, pa: 0, cnet: 0, vsNet: {} };
    const add = (rec, k) => { rec[k]++; };
    for (const r of res) {
      const A = r.win, B = r.lose;
      for (const [x, y] of [[A, B], [B, A]]) {
        const k = r.tie ? 't' : (x === A ? 'w' : 'l');
        add(T[x].all, k);
        if (DIV_OF[x] === DIV_OF[y]) add(T[x].div, k);
        if (CONF_OF[x] === CONF_OF[y]) add(T[x].conf, k);
        T[x].vs[y] = T[x].vs[y] || blank();
        add(T[x].vs[y], k);
        T[x].opp.push(y);
        if (k === 'w') T[x].beat.push(y);
      }
      for (const [t, n] of r.pts) T[t].net += n;
      if (r.sc) for (const [t, f, a] of r.sc) { const o = t === r.win ? r.lose : r.win; T[t].vsNet[o] = (T[t].vsNet[o] || 0) + f - a; T[t].pf += f; T[t].pa += a; if (CONF_OF[r.win] === CONF_OF[r.lose]) T[t].cnet += f - a; }
    }
    return T;
  }
  const pct = (r) => { const g = r.w + r.l + r.t; return g ? (r.w + 0.5 * r.t) / g : 0; };
  const sum = (rs) => rs.reduce((a, r) => ({ w: a.w + r.w, l: a.l + r.l, t: a.t + r.t }), { w: 0, l: 0, t: 0 });

  // ---- tiebreak step metrics ----
  function h2h(T, set) { // combined record vs the others in set
    const m = {};
    for (const x of set) m[x] = pct(sum(set.filter(y => y !== x).map(y => T[x].vs[y] || { w: 0, l: 0, t: 0 })));
    return m;
  }
  function h2hPlayedAll(T, set) { // every pair has played (for multi-team division H2H we use combined record regardless)
    for (const x of set) for (const y of set) if (x !== y && !T[x].vs[y]) return false;
    return true;
  }
  function commonOpps(T, set) {
    let common = null;
    for (const x of set) {
      const s = new Set(T[x].opp.filter(o => !set.includes(o)));
      common = common ? new Set([...common].filter(o => s.has(o))) : s;
    }
    return common || new Set();
  }
  function commonRec(T, set) {
    const c = commonOpps(T, set), m = {}, n = {};
    for (const x of set) { const r = sum([...c].map(o => T[x].vs[o] || { w: 0, l: 0, t: 0 })); m[x] = pct(r); n[x] = r.w + r.l + r.t; }
    return { m, n };
  }
  function sov(T, set) { const m = {}; for (const x of set) { const r = sum(T[x].beat.map(o => T[o].all)); m[x] = pct(r); } return m; }
  function sos(T, set) { const m = {}; for (const x of set) { const r = sum(T[x].opp.map(o => T[o].all)); m[x] = pct(r); } return m; }
  function commonNet(T, set, res) { return Object.fromEntries(set.map(x => [x, 0])); }
  function netAll(T, set) { return Object.fromEntries(set.map(x => [x, T[x].net])); }

  function rankIn(T, pool, key, higherBetter) { // competition ranking, 1 = best
    const r = {};
    for (const x of pool) r[x] = 1 + pool.filter(y => higherBetter ? T[y][key] > T[x][key] : T[y][key] < T[x][key]).length;
    return r;
  }
  function combinedRank(T, set, pool) { // lower combined rank is better -> return negative so higher = better
    const a = rankIn(T, pool, 'pf', true), b = rankIn(T, pool, 'pa', false);
    return Object.fromEntries(set.map(x => [x, -(a[x] + b[x])]));
  }
  const confPool = (t) => Object.keys(CONF_OF).filter(x => CONF_OF[x] === CONF_OF[t]);
  const EPS = 1e-9;
  function best(set, m) { const mx = Math.max(...set.map(x => m[x])); return set.filter(x => m[x] > mx - EPS); }

  // Returns {winner, reason} for top of set, or {reduced:[...], reason} when the set shrinks but >1 remain.
  function stepThrough(T, set, mode) {
    const steps = [];
    if (mode === 'div') {
      steps.push(['head-to-head', () => h2h(T, set)]);
      steps.push(['division record', () => Object.fromEntries(set.map(x => [x, pct(T[x].div)]))]);
      steps.push(['record vs. common opponents', () => commonRec(T, set).m]);
      steps.push(['conference record', () => Object.fromEntries(set.map(x => [x, pct(T[x].conf)]))]);
      steps.push(['strength of victory', () => sov(T, set)]);
      steps.push(['strength of schedule', () => sos(T, set)]);
      steps.push(['combined ranking in points scored and allowed (conference)', () => combinedRank(T, set, confPool(set[0]))]);
      steps.push(['combined ranking in points scored and allowed (all teams)', () => combinedRank(T, set, Object.keys(CONF_OF))]);
      steps.push(['net points in common games', () => { const c = [...commonOpps(T, set)]; return Object.fromEntries(set.map(x => [x, c.reduce((n, o) => n + (T[x].vsNet[o] || 0), 0)])); }]);
      steps.push(['net points (all games)', () => netAll(T, set)]);
    } else {
      // wild card / seeding
      if (set.length === 2) steps.push(['head-to-head', () => (T[set[0]].vs[set[1]] ? h2h(T, set) : Object.fromEntries(set.map(x => [x, 0])))]);
      else steps.push(['head-to-head sweep', () => {
        const m = Object.fromEntries(set.map(x => [x, 0.5]));
        for (const x of set) {
          const others = set.filter(y => y !== x);
          if (others.every(y => T[x].vs[y] && T[x].vs[y].w > 0 && T[x].vs[y].l === 0 && T[x].vs[y].t === 0)) m[x] = 1;
          else if (others.every(y => T[x].vs[y] && T[x].vs[y].l > 0 && T[x].vs[y].w === 0 && T[x].vs[y].t === 0)) m[x] = 0;
        }
        return m;
      }]);
      steps.push(['conference record', () => Object.fromEntries(set.map(x => [x, pct(T[x].conf)]))]);
      steps.push(['record vs. common opponents', () => { const { m, n } = commonRec(T, set); return set.every(x => n[x] >= 4) ? m : Object.fromEntries(set.map(x => [x, 0])); }]);
      steps.push(['strength of victory', () => sov(T, set)]);
      steps.push(['strength of schedule', () => sos(T, set)]);
      steps.push(['combined ranking in points scored and allowed (conference)', () => combinedRank(T, set, confPool(set[0]))]);
      steps.push(['combined ranking in points scored and allowed (all teams)', () => combinedRank(T, set, Object.keys(CONF_OF))]);
      steps.push(['net points in conference games', () => Object.fromEntries(set.map(x => [x, T[x].cnet]))]);
      steps.push(['net points (all games)', () => netAll(T, set)]);
    }
    for (const [name, f] of steps) {
      const m = f();
      // wildcard sweep step: a team swept by all is removed even if no one swept
      const b = best(set, m);
      if (b.length === 1) return { winner: b[0], reason: name };
      if (b.length < set.length) return { reduced: b, reason: name };
    }
    return { winner: [...set].sort()[0], reason: 'coin toss' };
  }

  function topOf(T, set, mode) {
    let s = [...set], reason = null; const steps = [];
    while (s.length > 1) {
      const r = stepThrough(T, s, mode);
      steps.push({ set: [...s], reason: r.reason, kept: r.winner ? [r.winner] : r.reduced });
      if (r.winner) return { team: r.winner, reason: r.reason, steps, set: [...set] };
      s = r.reduced; reason = r.reason;
    }
    return { team: s[0], reason, steps, set: [...set] };
  }

  function rankDivision(T, teams) {
    const order = [], why = {};
    let rem = [...teams];
    while (rem.length) {
      const mx = Math.max(...rem.map(t => pct(T[t].all)));
      const tied = rem.filter(t => pct(T[t].all) > mx - EPS);
      const r = tied.length > 1 ? topOf(T, tied, 'div') : { team: tied[0], reason: null };
      order.push(r.team); if (tied.length > 1) why[r.team] = r;
      rem = rem.filter(t => t !== r.team);
    }
    return { order, why };
  }

  // Pick the top team from candidates for a wildcard/seeding slot
  function pickWild(T, cands, divRank) {
    const mx = Math.max(...cands.map(t => pct(T[t].all)));
    let tied = cands.filter(t => pct(T[t].all) > mx - EPS);
    if (tied.length === 1) return { team: tied[0], reason: null };
    // keep only highest-ranked club from each division
    const byDiv = {};
    for (const t of tied) { const d = DIV_OF[t]; if (!byDiv[d] || divRank[t] < divRank[byDiv[d]]) byDiv[d] = t; }
    const reps = Object.values(byDiv);
    if (reps.length === 1) return { team: reps[0], reason: 'division tiebreaker', tied, reps };
    const r = topOf(T, reps, 'wc'); r.tied = tied; r.reps = reps; return r;
  }

  function seed(games, picks, conf = 'NFC') {
    const res = results(games, picks);
    const T = buildTables(res);
    const divs = Object.keys(DIVS).filter(d => d.startsWith(conf));
    const divRank = {}, winners = [], divOrder = {}, log = [];
    for (const d of divs) {
      const { order, why } = rankDivision(T, DIVS[d]);
      divOrder[d] = order;
      for (const r of Object.values(why)) log.push({ kind: 'div', div: d, ...r });
      order.forEach((t, i) => { divRank[t] = i; });
      winners.push(order[0]);
    }
    const seeds = [], reasons = {};
    let rem = [...winners];
    while (rem.length) { const r = pickWild(T, rem, divRank); seeds.push(r.team); if (r.reason) { reasons[r.team] = r.reason; log.push({ kind: 'seed', slot: seeds.length, ...r }); } rem = rem.filter(t => t !== r.team); }
    let pool = divs.flatMap(d => DIVS[d]).filter(t => !winners.includes(t));
    while (seeds.length < 16 && pool.length) { const r = pickWild(T, pool, divRank); seeds.push(r.team); if (r.reason) { reasons[r.team] = r.reason; log.push({ kind: 'seed', slot: seeds.length, ...r }); } pool = pool.filter(t => t !== r.team); }
    const rec = Object.fromEntries(Object.keys(T).map(t => [t, T[t].all]));
    return { seeds, reasons, divOrder, rec, T, log };
  }

  // ---- plain-English explanation of a tiebreaker step for a set of teams
  const fmtR = r => `${r.w}-${r.l}${r.t ? '-' + r.t : ''}`;
  function stepValues(T, set, reason) {
    const z = { w: 0, l: 0, t: 0 };
    const v = {};
    for (const x of set) {
      const others = set.filter(y => y !== x);
      if (/head-to-head/.test(reason)) v[x] = fmtR(sum(others.map(y => T[x].vs[y] || z)));
      else if (reason === 'division record') v[x] = fmtR(T[x].div);
      else if (reason === 'conference record') v[x] = fmtR(T[x].conf);
      else if (/common opponents/.test(reason)) { const c = [...commonOpps(T, set)]; v[x] = fmtR(sum(c.map(o => T[x].vs[o] || z))); }
      else if (reason === 'strength of victory') v[x] = pct(sum(T[x].beat.map(o => T[o].all))).toFixed(3).replace(/^0/, '');
      else if (reason === 'strength of schedule') v[x] = pct(sum(T[x].opp.map(o => T[o].all))).toFixed(3).replace(/^0/, '');
      else if (/net points/.test(reason)) v[x] = (reason.includes('conference') ? T[x].cnet : T[x].net);
      else v[x] = null;
    }
    return v;
  }
  function explain(s, team, NAME) {
    const N = t => (NAME && NAME[t]) || t, T = s.T, out = [];
    const list = (arr) => arr.length < 3 ? arr.join(' and ') : arr.slice(0, -1).join(', ') + ' and ' + arr.slice(-1);
    for (const e of s.log) {
      const pool = e.reps || e.set || [];
      if (!pool.includes(team) || !e.steps) continue;
      // the step at which `team` was dropped (or won)
      let st = e.steps.find(x => x.set.includes(team) && !x.kept.includes(team));
      const won = e.team === team;
      if (!st && won) st = e.steps[e.steps.length - 1];
      if (!st) continue;
      const others = st.set.filter(x => x !== team);
      const vals = stepValues(T, st.set, st.reason);
      const recTxt = fmtR(T[team].all);
      const showVals = st.set.every(x => vals[x] !== null && vals[x] !== undefined) && st.reason !== 'coin toss';
      const ordered = [...st.kept, ...st.set.filter(x => !st.kept.includes(x))];
      const valTxt = showVals ? ' (' + ordered.map(x => `${N(x)} ${vals[x]}`).join(', ') + ')' : '';
      const what = e.kind === 'div' ? `for the ${e.div} title` : (e.slot === 1 ? 'for the No. 1 seed' : `for the No. ${e.slot} seed`);
      const meta = { reason: st.reason, teams: [...st.set].sort().join(','), what, rec: recTxt, names: st.set.map(N) };
      if (won) out.push({ ...meta, won: true, text: `${N(team)} and ${list(others.map(N))} finish ${recTxt}. The ${N(team)} win the tiebreaker ${what} on ${st.reason}${valTxt}.` });
      else {
        const winners = st.kept.map(N);
        out.push({ ...meta, won: false, text: `${N(team)} and ${list(others.map(N))} finish ${recTxt}. The ${list(winners)} ${winners.length > 1 ? 'advance' : 'win the tiebreaker ' + what} on ${st.reason}${valTxt}.` });
      }
    }
    return out;
  }

  const api = { DIVS, DIV_OF, CONF_OF, NFC, seed, results, buildTables, pct, explain };
  if (typeof module !== 'undefined') module.exports = api; else root.NFLSeed = api;
})(this);
