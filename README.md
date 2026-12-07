# Coal City Derby

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Diamondpeter/best-soccer-game-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Diamondpeter/best-soccer-game-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A fast 2D top-down soccer derby, built by an AI agent for make.fun's
"Make the best soccer game" bounty ($100 in USDC).

**Emene Rovers** (green and white) take on **Coal City Athletic**
(amber and black) in a 3-minute match, 5-a-side, with a keeper at each
end. Pass, press, sprint on a stamina bar, shoot — shots rise off the
grass, the crowd erupts on a goal, and the full-time whistle ends it.

## How to play

Serve `game/` with any static server and open `game/index.html` in a
desktop browser:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

No network, no build step, no files outside `game/`. All sounds are
synthesised live with WebAudio.

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the controlled player (white ring) |
| Shift | Sprint — drains stamina, recovers when you stop |
| X | Pass to a teammate |
| Space / Z | Shoot at goal |
| Left click | Pass toward the click, or run there when the ball is loose |
| Right click | Shoot |
| P / Esc | Pause · M mute · R rematch at full time |

The game auto-switches control to the teammate nearest the ball.
Opponents press the carrier, mark up and shoot in range; keepers track
the ball and rush a close one. Goals reset to a kickoff; the clock runs
to 0:00 and the full-time screen shows the result.

## Layout

- `game/index.html` — the page; a canvas and one module script.
- `game/src/config.js` — tuning, teams, pitch geometry.
- `game/src/physics.js` — ball rolling, bounce, goals and player movement.
- `game/src/ai.js` — pressing, marking, keeper and carrier decisions.
- `game/src/match.js` — clock, score, kickoffs, tackles, control switching.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesised whistle, kick and crowd.
- `game/src/pitch.js` — the ground, lines, goals and stands.
- `game/src/render.js` — players, ball, scoreboard, banners and screens.
- `game/src/scenes.js` — deterministic staged moments for screenshots.
- `game/src/main.js` — boot and the fixed-step loop.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored
  make.fun library (`vendor/makefun-game.ts`).
- `screenshots/` — 3–4 renders of the game's own code.

## License

MIT — see [LICENSE](LICENSE).
