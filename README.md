[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/qingchengfengxue/tidal-derby-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/qingchengfengxue/tidal-derby-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Tidal Derby v6

An original hand-coded 2D eleven-a-side football game for the browser. Cobalt Harbour face Ember Athletic for the **HARBOR CUP**: 22 humanoid players, a packed stadium, a broadcast scoreboard, a six-cell live data panel, three tactical shapes, weather, live expected-goals, penalty shootouts, goal replays, commentary and full-time statistics. The deterministic seed keeps every match reproducible.

## Run it

```bash
node serve.ts
```

Then open the local address printed by the server. Four camera-ready moments are available through `?shot=kickoff|build|strike|final`.

## v6 features

- **HARBOR CUP · 11-a-side · 2 halves · 3 formations · penalties · replays · clear/rain · live xG**
- `T` cycles 4-3-3 / 4-2-3-1 / 3-4-3 eleven-a-side formations and changes AI support positions.
- `W` switches clear / rain: player speed, ball drag, shot power and xG adapt.
- `R` replays the last goal from a rolling 120-frame buffer with an on-screen progress bar.
- A drawn match goes to an alternating best-of-three penalty shootout; click high or low to aim, or press Enter for a random direction. Sudden death follows if still level.
- Every shot records an xG value; the scoreboard, ticker and full-time panel show shots, xG and possession.
- Humanoid players wear numbered shirts, shorts, socks and boots; the controlled player has a gold ring and a name plate.
- Passes draw dashed target lines with a CHAIN bonus chip; shots draw a yellow arc, a white ball trail and a rise/speed chip.
- Bottom six-cell data panel, live ticker, tactical minimap, Harbour Cup banners and a packed reacting crowd are rendered by the game itself.

## Controls

- Move: arrow keys / A, S, D
- Sprint: Shift
- Pass: J or Space
- Shoot: K
- Switch player: Q
- Formation: T
- Weather: W
- Goal replay: R
- Pause: P or Escape
- Start / confirm / penalty: Enter or click

## Screenshots

All four are 1280×720 captures of the game's own Canvas rendering:

```text
screenshots/1-kickoff.jpg live 12:00 11-a-side panorama, 1-0, full pitch (?shot=kickoff)
screenshots/2-pass.jpg    pass build-up, 1-1, CHAIN x4 annotation (?shot=build)
screenshots/3-shot.jpg    rain, yellow shot arc, ball trail and crowd reaction (?shot=strike)
screenshots/4-final.jpg   compact FULL TIME 3-2 card with pitch and crowd visible (?shot=final)
```
