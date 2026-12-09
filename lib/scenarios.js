// This week's clinching and elimination scenarios for every NFC team.
const NFC_GOALS = ['berth', 'div', 'bye'];
function weekScenarios(m, W, log = () => {}) {
  const { games, open, NFC, search } = m;
  const wk = open.filter(i => games[i].w === W);
  const light = { variants: 2, rand: 120, cap: 10, samples: 600 };
  const strong = { variants: 5, rand: 1500, cap: 12, samples: 3000 };
  const nfcGame = i => NFC.includes(games[i].away) || NFC.includes(games[i].home);
  const winner = (i, side) => side === 'home' ? games[i].home : games[i].away;
  const out = { week: W, teams: {} };
  for (const team of NFC) {
    const tg = wk.find(i => games[i].away === team || games[i].home === team);
    const mySide = tg === undefined ? null : (games[tg].home === team ? 'home' : 'away');
    const other = s => s === 'home' ? 'away' : 'home';
    const res = {};
    for (const goal of NFC_GOALS) {
      const already = !search({}, team, goal, 'fail', strong) ? 'clinched' : (!search({}, team, goal, 'succ', strong) ? 'out' : 'open');
      const r = { status: already, clinch: [], elim: [] };
      res[goal] = r;
      if (already !== 'open') continue;
      for (const mode of ['clinch', 'elim']) {
        if (mode === 'elim' && goal === 'bye') continue;
        const smode = mode === 'clinch' ? 'fail' : 'succ';
        const holds = f => !search(f, team, goal, smode, strong);
        const imps = [];
        const covered = f => imps.some(x => x.lits.every(([i, sd]) => f[i] === sd));
        const minimize = f => {
          let cur = { ...f };
          const afc = Object.keys(cur).map(Number).filter(i => !nfcGame(i));
          if (afc.length) { const t = { ...cur }; afc.forEach(i => delete t[i]); if (holds(t)) cur = t; }
          for (const i of Object.keys(cur).map(Number)) { const t = { ...cur }; delete t[i]; if (holds(t)) cur = t; }
          const lits = Object.entries(cur).map(([i, sd]) => [+i, sd]).sort((x, y) => x[0] - y[0]);
          const key = lits.map(l => l.join(':')).join(';');
          if (!imps.some(x => x.key === key)) imps.push({ key, lits });
        };
        const bases = mySide ? [{ [tg]: mode === 'clinch' ? mySide : other(mySide) }, { [tg]: mode === 'clinch' ? other(mySide) : mySide }] : [{}];
        for (const base of bases) {
          const rel = wk.filter(i => !(i in base));
          let found = 0;
          for (let n = 0; n < 80 && found < 4 && imps.length < 8; n++) {
            const f = { ...base }; for (const i of rel) f[i] = Math.random() < .5 ? 'away' : 'home';
            if (covered(f)) continue;
            if (!search(f, team, goal, smode, light) && holds(f)) { minimize(f); found++; }
          }
        }
        // remove implicants that are supersets of others
        const sub = (a, b) => a.lits.every(l => b.lits.some(x => x[0] === l[0] && x[1] === l[1]));
        const fin = imps.filter(a => !imps.some(b => b !== a && b.lits.length < a.lits.length && sub(b, a)));
        r[mode] = fin.map(x => x.lits.map(([i, s]) => ({ g: i, win: winner(i, s), lose: winner(i, s === 'home' ? 'away' : 'home') })));
      }
      log(team, goal, r.status, 'clinch', r.clinch.length, 'elim', r.elim.length);
    }
    out.teams[team] = res;
  }
  return out;
}
module.exports = { weekScenarios };
