# SFGATE playoff trackers

Two pages, published by Netlify from the `site` folder:

- `/nfc/` — NFC version: No. 1 seed grid, full NFC picture, this week's clinching and elimination scenarios, and the pick-every-game tool.
- `/49ers/` — 49ers version: this week's clinching scenarios and what the teams chasing San Francisco need.

## How it updates

A GitHub Action (`.github/workflows/update.yml`) runs every Tuesday and Friday at 4:15 a.m. Pacific:

1. `scripts/fetch.js` pulls the season's schedule and results from ESPN's public scoreboard feed into `data/games.json`.
2. `scripts/build.js` reruns the model (simulations, tiebreakers, the No. 1 seed grid, this week's scenarios) and writes `site/assets/data.js`.
3. If anything changed, the Action commits it, and Netlify redeploys automatically.

You can also run it any time from GitHub: **Actions → Update playoff trackers → Run workflow**. A full run takes about 30–60 minutes.

## Run it locally

```
node scripts/fetch.js
node scripts/build.js        # full run
FAST=1 node scripts/build.js # quicker test run with fewer simulations
```

No packages to install; Node 18 or newer.
