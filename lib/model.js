// Model helpers shared by the build: simulations, clinch/elimination search, grid enumeration.
const E = require('./engine.js');
const { bounds } = require('./bounds.js');

function makeModel(raw) {
  const games = raw.map(r => ({ w: r[0], away: r[1], home: r[2], a: r[3], h: r[4], final: !!r[5], d: r[6] }));
  const open = games.map((g, i) => i).filter(i => !games[i].final);
  const NFC = E.NFC;
  const seed = p => E.seed(games, p);

  function goalMet(s, team, goal) {
    const k = s.seeds.indexOf(team);
    if (goal === 'berth') return k >= 0 && k < 7;
    if (goal === 'div') return s.divOrder[E.DIV_OF[team]][0] === team;
    if (goal === 'bye') return k === 0;
  }
  function remCount(fixed) {
    const r = {};
    for (const i of open) { if (i in fixed) continue; const g = games[i]; r[g.away] = (r[g.away] || 0) + 1; r[g.home] = (r[g.home] || 0) + 1; }
    return r;
  }
  const W = (rec, t) => rec[t].w + 0.5 * rec[t].t;

  // Adversarial search over the unfixed games: mode 'fail' looks for a completion where `team` misses `goal`,
  // mode 'succ' looks for one where it reaches it. Returns the completion or null if none was found.
  function search(fixed, team, goal, mode, opts = {}) {
    const base = seed(fixed).rec; const rem = remCount(fixed);
    const tMin = W(base, team), tMax = tMin + (rem[team] || 0);
    const pool = goal === 'div' ? NFC.filter(t => E.DIV_OF[t] === E.DIV_OF[team]) : NFC;
    const cont = new Set(pool.filter(t => t !== team && (mode === 'fail' ? W(base, t) + (rem[t] || 0) >= tMin : W(base, t) + (rem[t] || 0) >= tMax - 1)));
    const free = open.filter(i => !(i in fixed)); const p0 = { ...fixed }, cc = [], oth = [];
    for (const i of free) {
      const g = games[i];
      if (g.away === team) { p0[i] = mode === 'fail' ? 'home' : 'away'; continue; }
      if (g.home === team) { p0[i] = mode === 'fail' ? 'away' : 'home'; continue; }
      const a = cont.has(g.away), h = cont.has(g.home);
      if (a && h) cc.push(i);
      else if (a || h) { const cs = a ? 'away' : 'home'; p0[i] = mode === 'fail' ? cs : (cs === 'away' ? 'home' : 'away'); }
      else oth.push(i);
    }
    const ok = s => mode === 'fail' ? !goalMet(s, team, goal) : goalMet(s, team, goal);
    const cap = opts.cap || 12; const N = cc.length <= cap ? (1 << cc.length) : (opts.samples || 3000);
    const variants = opts.variants || 6;
    for (let v = 0; v < variants; v++) {
      for (const i of oth) p0[i] = v === 0 ? 'home' : v === 1 ? 'away' : (Math.random() < .5 ? 'away' : 'home');
      for (let m = 0; m < N; m++) {
        const p = { ...p0 };
        if (cc.length <= cap) cc.forEach((i, k) => p[i] = (m >> k) & 1 ? 'home' : 'away');
        else cc.forEach(i => p[i] = Math.random() < .5 ? 'away' : 'home');
        if (ok(seed(p))) return p;
      }
    }
    for (let n = 0; n < (opts.rand || 1500); n++) {
      const p = { ...fixed };
      for (const i of free) p[i] = Math.random() < .5 ? 'away' : 'home';
      for (const i of free) { if (games[i].away === team) p[i] = mode === 'fail' ? 'home' : 'away'; if (games[i].home === team) p[i] = mode === 'fail' ? 'away' : 'home'; }
      if (ok(seed(p))) return p;
    }
    return null;
  }

  function sim(N) {
    const st = {}; for (const t of NFC) st[t] = { po: 0, dv: 0, one: 0 };
    for (let n = 0; n < N; n++) {
      const p = {}; for (const i of open) p[i] = Math.random() < .5 ? 'away' : 'home';
      seed(p).seeds.forEach((t, k) => { if (k < 7) st[t].po++; if (k < 4) st[t].dv++; if (k === 0) st[t].one++; });
    }
    for (const t of NFC) { st[t].po /= N; st[t].dv /= N; st[t].one /= N; }
    return st;
  }

  return { games, open, NFC, seed, goalMet, search, sim, bounds: (team, opts) => bounds(games, {}, team, opts) };
}
module.exports = { makeModel, E };
