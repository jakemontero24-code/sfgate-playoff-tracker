// Pulls the 2026 NFL regular-season schedule and results from ESPN's public scoreboard feed
// and writes data/games.json as [week, away, home, awayScore, homeScore, final(0/1), "YYYY-MM-DDTHH:MM" UTC].
// If anything fails, the existing data/games.json is left untouched.
const fs = require('fs');
const path = require('path');
const SEASON = process.env.SEASON || '2026';
const OUT = path.join(__dirname, '..', 'data', 'games.json');

async function getWeek(w) {
  const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=${w}&dates=${SEASON}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'sfgate-playoff-tracker' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise(res => setTimeout(res, 2000 * attempt));
    }
  }
}

(async () => {
  const rows = [];
  for (let w = 1; w <= 18; w++) {
    const j = await getWeek(w);
    for (const ev of j.events || []) {
      const c = ev.competitions[0];
      const h = c.competitors.find(t => t.homeAway === 'home');
      const a = c.competitors.find(t => t.homeAway === 'away');
      const done = c.status.type.completed ? 1 : 0;
      rows.push([w, a.team.abbreviation, h.team.abbreviation, done ? +a.score : 0, done ? +h.score : 0, done, ev.date.replace('Z', '')]);
    }
  }
  if (rows.length !== 272) throw new Error('Expected 272 games, got ' + rows.length);
  const teams = new Set(rows.flatMap(r => [r[1], r[2]]));
  if (teams.size !== 32) throw new Error('Expected 32 teams, got ' + teams.size);
  rows.sort((x, y) => x[0] - y[0] || x[6].localeCompare(y[6]) || x[2].localeCompare(y[2]));
  const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  const next = JSON.stringify(rows);
  fs.writeFileSync(OUT, next);
  console.log(prev === next ? 'No changes in results.' : 'Updated data/games.json', '- final games:', rows.filter(r => r[5]).length);
})().catch(e => { console.error('Fetch failed, keeping existing data:', e.message); process.exit(0); });
