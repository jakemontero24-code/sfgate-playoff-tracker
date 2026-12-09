// Rebuilds site/assets/data.js from data/games.json: standings, simulations, scenarios and grid data.
const fs = require('fs'); const path = require('path');
const { makeModel, E } = require('../lib/model.js');
const { enumGrid } = require('../lib/grid.js');
const { weekScenarios } = require('../lib/scenarios.js');
const { NAMES } = require('../lib/teams.js');
const FAST = process.env.FAST === '1';
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'games.json'), 'utf8'));
const m = makeModel(raw); const { games, open, NFC } = m;
const NM = {}; for (const t in NAMES) NM[t] = NAMES[t][0];
const t0 = Date.now(); const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const MONTHS = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const ptDate = iso => new Date(new Date(iso + ':00Z').toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
const fmtDay = d => `${MONTHS[d.getMonth()]} ${d.getDate()}`;

// ---------- meta ----------
const finals = games.filter(g => g.final);
const lastWeek = finals.length ? Math.max(...finals.map(g => g.w)) : 0;
const nextWeek = open.length ? Math.min(...open.map(i => games[i].w)) : null;
const now = ptDate(new Date().toISOString().slice(0, 16));
const S0 = m.seed({});
const rec = t => { const r = S0.rec[t]; return r.w + '-' + r.l + (r.t ? '-' + r.t : ''); };
const left = {}; open.forEach(i => { const g = games[i]; left[g.away] = (left[g.away] || 0) + 1; left[g.home] = (left[g.home] || 0) + 1; });
let weekRange = '';
if (nextWeek) { const ds = open.filter(i => games[i].w === nextWeek && !/T05:00/.test(games[i].d)).map(i => ptDate(games[i].d)); if (ds.length) { const a = new Date(Math.min(...ds)), b = new Date(Math.max(...ds)); weekRange = a.getMonth() === b.getMonth() ? `${fmtDay(a)}-${b.getDate()}` : `${fmtDay(a)}-${fmtDay(b)}`; } }
const META = { built: new Date().toISOString(), stamp: `Updated ${fmtDay(now)}, ${now.getFullYear()}, after Week ${lastWeek}. Model of NFL tiebreakers by SFGATE; not an official NFL projection.`, lastWeek, nextWeek, weekRange, gamesLeft: Math.max(0, ...NFC.map(t => left[t] || 0)) };
log('meta', META.stamp, 'next week', nextWeek);

// ---------- simulations + bounds ----------
const N = FAST ? 20000 : 100000;
const sim = m.sim(N); log('sim done');
const B = {}; for (const t of NFC) { const b = m.bounds(t, { samples: 1500, variants: 3 }); B[t] = { best: b.best, worst: b.worst }; } log('bounds done');
const TABLE = S0.seeds.map((t, k) => ({ t, seed: k < 7 ? k + 1 : null, rec: rec(t), div: E.DIV_OF[t].replace('NFC ', ''),
  po: sim[t].po, dv: sim[t].dv, one: sim[t].one, zpo: sim[t].po === 0 && B[t].best > 7, zdv: sim[t].dv === 0 && B[t].best > 4, zone: sim[t].one === 0 && B[t].best > 1 }));

// ---------- grid: 49ers plus the three likeliest other No. 1 seeds ----------
const A = 'SF';
const rivals = NFC.filter(t => t !== A).sort((x, y) => (sim[y].one - sim[x].one) || (sim[y].po - sim[x].po)).slice(0, 3);
const T = [A, ...rivals];
const G = enumGrid(m, T, NM, { budget: FAST ? 150000 : 900000 }); log('grid done', 'key games', G.key4, 'V', G.V);
const range = t => ({ lo: S0.rec[t].w, hi: S0.rec[t].w + (left[t] || 0) });
const GRID = { T, names: T.map(t => NM[t]), colors: T.map(t => NAMES[t][1]), now: T.map(rec), range: T.map(range), D: G.D, TX: G.TX };

// ---------- pairwise tiebreaker pop-ups ----------
const REASON = r => r;
function h2hText(X) {
  const gs = games.filter(g => (g.away === A && g.home === X) || (g.away === X && g.home === A));
  if (!gs.length) return `The ${NM[A]} and ${NM[X]} don’t play each other this season, so head-to-head doesn’t apply.`;
  const done = gs.filter(g => g.final), todo = gs.filter(g => !g.final);
  const parts = done.map(g => { const aw = g.away === A ? g.a : g.h, xw = g.away === A ? g.h : g.a; return aw > xw ? `the ${NM[A]} beat the ${NM[X]} ${aw}-${xw}` : aw < xw ? `the ${NM[X]} beat the ${NM[A]} ${xw}-${aw}` : `the ${NM[A]} and ${NM[X]} tied ${aw}-${xw}`; });
  let s = done.length ? `Head-to-head is the first tiebreaker. In their ${done.length > 1 ? 'meetings' : 'meeting'} this season, ${parts.join(', and ')}.` : '';
  if (todo.length) s += ` They still play ${todo.length > 1 ? 'twice more' : 'each other'}${done.length ? '' : ', and head-to-head is the first tiebreaker'}.`;
  return s.trim();
}
const confRec = t => { const c = S0.T[t].conf; return c.w + '-' + c.l + (c.t ? '-' + c.t : ''); };
const TBX = {};
for (const [k, z] of Object.entries(G.TB)) {
  const [X, w] = k.split('|'); if (z.n < 30) continue;
  const tot = Object.values(z.steps).reduce((a, b) => a + b, 0) || 1;
  const byReason = {};
  for (const [sk, c] of Object.entries(z.steps)) { const [r, who] = sk.split('|'); const o = byReason[r] = byReason[r] || { c: 0, a: 0 }; o.c += c; if (who === A) o.a += c; }
  const steps = Object.entries(byReason).sort((a, b) => b[1].c - a[1].c).filter(([, o]) => o.c / tot >= 0.05).map(([r, o]) => {
    const share = Math.round(100 * o.c / tot), aw = Math.round(100 * o.a / o.c);
    const who = aw >= 95 ? `the ${NM[A]} always won it` : aw <= 5 ? `the ${NM[X]} always won it` : `the ${NM[A]} won it ${aw}% of the time`;
    return `<b>${r[0].toUpperCase() + r.slice(1)}</b> decided it in ${share}% of these scenarios, and ${who}.`;
  });
  const one = Object.entries(z.one).sort((a, b) => b[1] - a[1]);
  const shareTxt = one.map(([t, c]) => `${NM[t]} ${Math.round(100 * c / z.n)}%`).filter(x => !/ 0%$/.test(x)).join(', ');
  const recTxt = w + '-' + (17 - w);
  TBX[k] = { t: `If the ${NM[A]} and ${NM[X]} both finish ${recTxt}`, p: [h2hText(X), `Right now the ${NM[A]} are ${confRec(A)} against NFC teams and the ${NM[X]} are ${confRec(X)}. Conference record is next when head-to-head doesn’t settle it, so it often comes down to which games each team loses: losses to NFC teams count against it, losses to AFC teams don’t.`, ...steps], s: shareTxt };
}

// ---------- rival cards for the 49ers page ----------
const sched = t => open.filter(i => games[i].away === t || games[i].home === t).map(i => games[i].away === t ? `at ${NM[games[i].home]}` : `vs. ${NM[games[i].away]}`);
const idx = t => T.indexOf(t);
function share(X, xw, cond) { let n = 0, c = 0; for (const [key, d] of Object.entries(G.D)) { const v = key.split('|').map(Number); if (v[idx(X)] !== xw || !cond(v)) continue; n += d[2]; c += (d[0][X] || 0) * d[2]; } return n ? c / n : null; }
function cards() {
  const out = [];
  const aLo = range(A).lo, aL = S0.rec[A].l, aLeft = left[A] || 0;
  for (const X of rivals) {
    const { lo, hi } = range(X); const bullets = [];
    if (hi - lo < 0) continue;
    const recs = []; for (let x = hi; x >= Math.max(lo, hi - 3); x--) recs.push(x);
    for (const x of recs) {
      const label = x === hi && (left[X] || 0) > 0 ? `Win out (${x}-${17 - x})` : `Finish ${x}-${17 - x}`;
      const per = []; for (let s = range(A).hi; s >= aLo; s--) per.push([s, share(X, x, v => v[0] === s)]);
      const valid = per.filter(([, p]) => p !== null);
      if (!valid.length) continue;
      const yes = valid.filter(([, p]) => p >= 0.97).map(([s]) => s);
      const tie = valid.find(([s, p]) => s === x && p > 0.03 && p < 0.97);
      const maxP = Math.max(...valid.map(([, p]) => p));
      let t;
      const lossesNeeded = s => 17 - s - aL; // how many more 49ers losses to finish at s wins
      const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
      const lose = (n, to) => n >= aLeft ? `the ${NM[A]} ${to ? 'to ' : ''}lose out` : `the ${NM[A]} ${to ? 'to ' : ''}lose at least ${NUM[n] || n} of their last ${NUM[aLeft] || aLeft}`;
      if (maxP < 0.03) t = `They can’t realistically get the No. 1 seed at this record.`;
      else if (yes.length) {
        const s0 = Math.max(...yes); const n = lossesNeeded(s0);
        t = n <= 0 ? `The No. 1 seed is theirs.` : `The No. 1 seed is theirs if ${lose(n)}.`;
        if (Math.min(...valid.filter(([s]) => s <= s0).map(([, p]) => p)) < 0.995) t += ` In a handful of scenarios, another team still finishes ahead.`;
        if (tie) t += ` If the ${NM[A]} also finish ${x}-${17 - x}, tiebreakers decide it; the ${NM[X]} got the seed in ${Math.round(tie[1] * 100)}% of those scenarios.`;
        else { const at = valid.find(([s]) => s === x); if (at && at[1] <= 0.03) t += ` If the ${NM[A]} also finish ${x}-${17 - x}, the ${NM[A]} win the tiebreaker.`; }
      } else {
        const bestP = maxP; const s1 = Math.max(...valid.filter(([, p]) => p >= bestP - 0.05).map(([s]) => s)); const n = lossesNeeded(s1);
        t = `They’d need ${n > 0 ? lose(n, true) : `the ${NM[A]} to stumble`}, and even then they get the No. 1 seed in only about ${Math.round(bestP * 100)}% of scenarios, because other teams can still finish ahead of them.`;
      }
      if (yes.length && maxP < 0.995) { const s0 = Math.max(...yes); }
      bullets.push({ label, text: t });
    }
    out.push({ t: X, name: NM[X], color: NAMES[X][1], rec: rec(X), left: sched(X), bullets });
  }
  return out;
}
const CARDS = cards(); log('cards done');

// ---------- this week's scenarios ----------
let WEEK = null;
if (nextWeek) WEEK = process.env.SCEN_FILE ? JSON.parse(fs.readFileSync(process.env.SCEN_FILE, 'utf8')) : weekScenarios(m, nextWeek, (...a) => log('scen', ...a));
log('scenarios done');
const GAMES_THIS_WEEK = nextWeek ? open.filter(i => games[i].w === nextWeek).map(i => ({ i, away: games[i].away, home: games[i].home, d: games[i].d })) : [];

// ---------- 49ers this-week grid: evaluate each combination of the games that matter ----------
let SFWEEK = null;
if (WEEK) {
  const sw = WEEK.teams[A]; const strong = { variants: 5, rand: 1500, cap: 12, samples: 3000 };
  const gset = new Set(); for (const goal of ['berth', 'div', 'bye']) for (const imp of sw[goal].clinch) for (const l of imp) gset.add(l.g);
  const gs = [...gset].sort((a, b) => (games[a].away === A || games[a].home === A ? -1 : 0) - (games[b].away === A || games[b].home === A ? -1 : 0) || a - b);
  let cells = null;
  if (gs.length >= 1 && gs.length <= 2) {
    cells = {};
    const combos = gs.length === 1 ? [['away'], ['home']] : [['away', 'away'], ['away', 'home'], ['home', 'away'], ['home', 'home']];
    for (const c of combos) {
      const f = {}; gs.forEach((g, j) => f[g] = c[j]);
      const st = {}; for (const goal of ['berth', 'div', 'bye']) st[goal] = sw[goal].status === 'clinched' ? 'yes' : sw[goal].status === 'out' ? 'out' : (!m.search(f, A, goal, 'fail', strong) ? 'yes' : 'open');
      cells[c.join('|')] = st;
    }
  }
  const nextA = open.filter(i => (games[i].away === A || games[i].home === A) && games[i].w > nextWeek).sort((a, b) => games[a].w - games[b].w)[0];
  SFWEEK = { status: { berth: sw.berth.status, div: sw.div.status, bye: sw.bye.status }, games: gs.map(i => ({ i, away: games[i].away, home: games[i].home, d: games[i].d })), cells,
    next: nextA !== undefined ? { w: games[nextA].w, away: games[nextA].away, home: games[nextA].home, d: games[nextA].d } : null };
}
log('sf week done');

const DATA = { META, GAMES: raw, TABLE, SIMN: N, GRID, TBX, CARDS, WEEK, SFWEEK, A, DIVA: E.DIV_OF[A] };
for (const f of ['engine.js', 'bounds.js', 'teams.js']) fs.copyFileSync(path.join(__dirname, '..', 'lib', f), path.join(__dirname, '..', 'site', 'assets', f));
fs.writeFileSync(path.join(__dirname, '..', 'site', 'assets', 'data.js'), 'window.DATA=' + JSON.stringify(DATA) + ';\n');
log('wrote site/assets/data.js', (JSON.stringify(DATA).length / 1024).toFixed(0) + 'KB');
