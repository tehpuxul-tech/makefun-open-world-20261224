# makefun-open-world-20261224

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/tehpuxul-tech/makefun-open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/tehpuxul-tech/makefun-open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Auralis — The Five Relics**: a complete open-world action RPG that runs in
the browser with zero assets and zero network requests — every tree, house,
monster and melody is generated in code. Roam a 4800×3600 world across five
biomes (Whisperwood Forest, Emberfall Plains and its village, the Suncracked
Desert, the Frostveil Peaks, and the Gullcry Coast), follow a five-quest
story chain from Elder Mira's plea to the Frost Guardian boss fight, talk to
six villagers, battle slimes, wolves, scorpions, wraiths, crabs and the
Guardian, level up, gather coins, gems and potions, and watch a full
day/night cycle with rain, snowfall and sandstorms roll over the land.
Minimap, full world map, quest tracker with a guiding star, save-to-browser
progress, synthesized music and sound effects, and touch controls included.

Controls: WASD/arrows move, SHIFT sprint, SPACE attack, E talk, Q potion,
M world map, H help, ESC pause/close.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or simply open `game/index.html` in a desktop browser — it also runs from
`file://`. Hand in the entry (headless world simulation, copies `game/` +
`screenshots/`, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
