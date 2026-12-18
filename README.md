# SHUTTERLINE

![make.fun bounty](https://make.fun/badge/best-stealth-game-20261216-1200.svg)
![rank](https://make.fun/badge/best-stealth-game-20261216-1200/warcomander/shutterline-roll-the-display-walls/rank.svg)
![reward](https://make.fun/badge/best-stealth-game-20261216-1200/warcomander/shutterline-roll-the-display-walls/reward.svg)

Entry for the [make.fun best stealth game bounty](https://make.fun/bounty/best-stealth-game-20261216-1200).

**Roll the display walls, snap the shutters — every guard's cone is a
door you close, or leave open for the gold.**

A top-down museum heist: eight kinds of guard walk learnable patrols
behind honest amber vision cones that stop at cover. You cannot
darken the room, but the room moves — rolling display partitions are
cover you push (loudly: castors sing and heads turn), shutters snap
shut to cut cones and patrol routes alike. Detection fills inside a
cone and drains behind a rolled wall; a grazed cone is a near miss,
not a death. At every gilded relic, answer YOUR CALL: rush it at
full price while every cone turns, or wait one shutter cycle for 65%.

- 24 galleries, 6 wings, 5 curators
- 8 guard types, 60 relics, 36 tools
- Patrol intent NEXT/THEN, exit-route cone forecast, loot ledger
- Coin-toss distractions, smoke, crouch, sprint noise, footstep audio

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. No network requests, no build step.

Controls: WASD/arrows move, Shift sprint, C crouch, walk into a
partition to roll it, E snap shutter, Q smoke, click coin toss,
1/2 answer YOUR CALL, Enter next gallery after escaping.

## Layout

- `game/src/galleries-24-wings-6-curators-5.js` — seeded floors, sight lines
- `game/src/guards-8-types-vision-cones.js` — patrols, cones, intent
- `game/src/relics-60-tools-36-ledger.js` — loot, tools, YOUR CALL pricing
- `game/src/roll-walls-snap-shutters.js` — the moving room, cone forecast
- `game/src/detection-near-miss-recovery.js` — suspicion, near miss, recovery
- `game/src/museum-art-lighting-safety.js` — art where light means safety
- `game/src/shutterline-main-your-call.js` — loop, HUD, input
