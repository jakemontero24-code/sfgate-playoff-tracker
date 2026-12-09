// Exhaustive enumeration of every outcome of the remaining games that involve the grid teams,
// with the rest of the league filled in at random. Produces the No. 1 seed grid data,
// pairwise tiebreaker summaries and the data behind the rival cards.
function enumGrid(m, T, NM, opts = {}) {
  const { games, open, seed } = m;
  const E = require('./engine.js');
  const key4 = open.filter(i => T.includes(games[i].away) || T.includes(games[i].home));
  const rest = open.filter(i => !key4.includes(i));
  const k = key4.length;
  const budget = opts.budget || 900000;
  const V = Math.max(1, Math.floor(budget / Math.pow(2, k)));
  const R = {}; const TB = {};
  const A = T[0];
  for (let mm = 0; mm < (1 << k); mm++) {
    const p = {}; key4.forEach((i, j) => p[i] = (mm >> j) & 1 ? 'home' : 'away');
    for (let v = 0; v < V; v++) {
      for (const i of rest) p[i] = Math.random() < .5 ? 'away' : 'home';
      const s = seed(p);
      const key = T.map(t => s.rec[t].w).join('|');
      const o = R[key] = R[key] || { n: 0, w: {}, tb: {} }; o.n++;
      const one = s.seeds[0]; o.w[one] = (o.w[one] || 0) + 1;
      const ex = E.explain(s, one, NM).filter(x => (x.what === 'for the No. 1 seed' || /title/.test(x.what)) && x.teams.split(',').some(t => T.includes(t) && t !== one));
      for (const t of ex) { const kk = t.what + '|' + t.reason + '|' + t.teams + '|' + one; const z = o.tb[kk] = o.tb[kk] || { c: 0, texts: {} }; z.c++; z.texts[t.text] = (z.texts[t.text] || 0) + 1; }
      // pairwise ties between team A and each rival
      for (const X of T.slice(1)) {
        if (s.rec[A].w !== s.rec[X].w || s.rec[A].t || s.rec[X].t) continue;
        const pk = X + '|' + s.rec[A].w; const z = TB[pk] = TB[pk] || { n: 0, one: {}, steps: {} }; z.n++;
        z.one[one] = (z.one[one] || 0) + 1;
        const exA = E.explain(s, A, NM).filter(x => x.what === 'for the No. 1 seed' && x.teams.split(',').includes(X));
        for (const x of exA) { const sk = x.reason + '|' + (x.won ? A : 'other'); z.steps[sk] = (z.steps[sk] || 0) + 1; }
      }
    }
  }
  // compact grid data
  const TX = []; const ti = t => { let i = TX.indexOf(t); if (i < 0) { TX.push(t); i = TX.length - 1; } return i; };
  const D = {};
  for (const [key, o] of Object.entries(R)) {
    const w = {}; for (const [t, c] of Object.entries(o.w)) w[t] = Math.round(1000 * c / o.n) / 1000;
    const ex = Object.values(o.tb).sort((a, b) => b.c - a.c).filter(z => z.c / o.n >= 0.15).slice(0, 3).map(z => {
      const ts = Object.entries(z.texts).sort((a, b) => b[1] - a[1]);
      const t = ts[0][1] / z.c >= 0.9 ? ts[0][0] : ts[0][0].replace(/ \([^()]*\)\.$/, '.');
      return [ti(t), Math.round(100 * z.c / o.n)];
    });
    D[key] = [w, ex, o.n];
  }
  return { T, key4: k, V, D, TX, TB };
}
module.exports = { enumGrid };
