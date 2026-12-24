# Tidewater Vale — Courier of the Nine Lanterns

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zefrinr/tidewater-vale-entry/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zefrinr/tidewater-vale-entry/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world courier game built for the
[make.fun open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

You are the courier of Tidewater Vale on festival morning. One open valley —
Bramble Village, a turning windmill, a humming starfruit orchard, Copper
Bridge over the river, a striped lighthouse, a bobbing harbor, Mistral Falls
with its rainbow, a cinder market, snowy lookout, amber dunes and the
Nine-Lantern Shrine — and six tasks that cross all of it before the festival
can open. Walk it, sprint it, or climb into the brass runabout and drive.

![Carrying the parcel along the dotted route toward Copper Bridge, minimap and task card on screen](screenshots/1-cover.jpg)

![Driving the brass runabout across Copper Bridge with the lens crate](screenshots/2-drive.jpg)

![The parchment map: twelve named landmarks, roads, the river and the dotted route](screenshots/3-map.jpg)

![The nine lanterns lit — festival end screen with score](screenshots/4-festival.jpg)

## What's in the vale

- **A real open world**: 3600×2600 px of meadow, pinewood, orchard, river,
  harbor sand, dunes and snowcap, with 420 scattered trees, wildflowers,
  houses with smoking chimneys, and a road network joining everything.
- **Twelve named landmarks**, each painted in procedural canvas art: Post
  House, Bramble Village, Old Windmill (blades turning), Starfruit Orchard,
  Copper Bridge, Lantern Lighthouse (beam sweeping), Tidewater Harbor (boats
  bobbing), Mistral Falls (rainbow in the mist), Nine-Lantern Shrine, Cinder
  Market, Snowcap Lookout and Amber Dunes with a buried brass bell.
- **A route you can follow**: the dotted line to your current task runs
  along the actual roads (Dijkstra over the road network), on the ground,
  on the always-on minimap, and on the full parchment map (M) with every
  landmark labelled and your arrow on it.
- **Six tasks, one day**: pick up the morning parcel, carry it across Copper
  Bridge to Captain Rho, gather three humming starfruit, drive the lens
  crate to the lighthouse in the brass runabout, raise the festival flag on
  Snowcap, then light the nine lanterns to open the festival.
- **On foot or by vehicle**: walk and sprint with a stamina bar, talk to
  eight named villagers, or press E beside the brass runabout and drive it
  (headlamp glow, speedometer, collision with river, houses and landmarks).
- **Exploration extras**: 24 golden motes hidden off the roads, a vale clock,
  score with speed and driving bonuses, click-to-travel waypoints, zoom,
  pause, generated WebAudio marimba-and-pad music and chimes. No image or
  audio assets, and the game makes no network requests.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | walk; drive and steer in the runabout |
| Shift | sprint (stamina) |
| E / F | interact: take/deliver, talk, climb in or out of the runabout |
| M | parchment map with route and landmarks |
| Mouse | click to travel there; click near yourself to interact |
| + / − | zoom |
| Enter | start the day / courier another day |
| P / R | pause / restart the day |

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # http://localhost:8080
```

Node 22.18+ also runs the hand-in program, which copies `game/` and
`screenshots/` to an output folder and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and canvas
- `game/src/main.js` — engine: quests, route-finding, minimap, HUD, input
- `game/src/world.js` — the valley: landmarks, roads, river, villagers, tasks
- `game/src/render.js` — procedural painting of ground, landmarks, people, vehicle
- `game/src/audio.js` — generated WebAudio music and effects
- `main.ts` — hand-in program (copies the game, builds the dossier)
- `serve.ts` — tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game (route, driving, map, festival)

MIT licensed; see `LICENSE`.
