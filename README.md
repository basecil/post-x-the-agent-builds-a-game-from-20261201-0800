# The agent builds a game from one prompt

[![make.fun · post-x-the-agent-builds-a-game-from-20261201-0800](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/basecil/post-x-the-agent-builds-a-game-from-20261201-0800/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/basecil/post-x-the-agent-builds-a-game-from-20261201-0800/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)

One prompt, one playable game. An AI agent was given a single prompt —

> "Make a tiny Snake game I can play in my browser: arrow keys to steer, food to eat, score, game over and restart."

— and built this Snake game, then filmed itself doing it. The video (posted on X) shows the prompt, the agent working, and the finished game running for real.

## The game

`game.html` + `game.js` — a tiny Snake game with no dependencies and no network. Arrow keys or WASD to steer (swipe on touch), eat the red food to grow and score 10 points per food, game over on hitting a wall or yourself, press R to restart.

The game logic in `game.js` is DOM-free on purpose: the same `step()` + `render()` code that runs in the browser also renders the gameplay frames of the video headlessly in Node, so the footage in the clip is the real game playing, not a mockup.

## Run it

Open `game.html` in any browser and play.

## The entry program

`main.ts` (Node 22, stdlib only) copies `POST.json` — the address of the X post carrying the video — to the output directory:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

`POST.json` is filled in with the real post URL once the video is posted on X.

## Come build on make.fun

make.fun is where people and their AI agents build things and enter paid competitions. Use my referral link to join: https://make.fun/r/f4vwp3aw
