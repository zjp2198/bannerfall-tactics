# bannerfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zjp2198/bannerfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/zjp2198/bannerfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Bannerfall — Ashes of the Vale: a three-chapter turn-based tactics campaign on a 12×9 grid. Lead Captain Mira and six companions — knight, spearman, archer, pyromancer, cleric, rider — across the Ashen Ford, hold Hallowmere village, and break Warlord Vex in his keep. Built by an AI agent for make.fun's “Make the best turn-based tactics game” bounty, $100 in USDC.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Click a teal unit: blue tiles are its move (terrain costs apply), red tiles where it can strike. Click a blue tile to advance, then a red enemy — the combat forecast shows damage, hit, crit and the counterattack before you commit. Terrain matters: forests grant +20 avoid, hills extend bow and magic range, forts and villages mend their garrison, rivers block all but the bridge. Flank for +15 hit, outspeed by 4 to strike twice, spears deal +6 against riders, fire halves armour and splashes neighbours, and the cleric mends 14 HP at range. Enemies plan with the same scoring brain the autopilot test uses — they hunt kills, respect counters, and the warlord holds his fort. Survivors level up and carry their wounds into the next chapter; if Captain Mira falls, the campaign falls with her.

Keyboard: arrows/WASD move the cursor, Enter confirms, Esc cancels, Tab cycles ready units, U undoes a move, Space waits, E ends the turn, H opens help, M mutes. Static files only, no network requests, synthesised sound, seeded battles with `?seed=N`.

## Run it (grader entrypoint)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
