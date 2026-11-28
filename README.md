# Turkey Run — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Wanfeng1028/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Wanfeng1028/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A side-scrolling escape runner: a turkey flees the farm at dusk, 2000 m from the
Thanksgiving oven and the farmer who wants it for dinner. Jump fences, hay bales,
puddles and the glowing oven; slide under the falling carving knife; grab corn to
push the farmer back and golden feathers for a shield and a burst of speed. Three
catches and you are dinner — reach 2000 m and you are free.

## How to play

- **Jump:** Space / ArrowUp / W / click
- **Slide:** ArrowDown / S (duck under the falling knife)
- **Pause:** P / Esc · **Mute:** M · **Restart:** R
- Best score is kept in localStorage. Synthesized WebAudio music and effects —
  no audio files, no network requests, everything plays offline.

## How to run

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
Staged screenshots: open `game/index.html?shot=title|play|caught|escaped&seed=7`.

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
