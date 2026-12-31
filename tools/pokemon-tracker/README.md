# Pokémon tracker

Reads your game from BizHawk and sends it to the server, which logs the run and updates the stream overlay.

```
BizHawk (tracker.lua) -> live.json -> forward.mjs -> server -> overlay in OBS, Pokémon Runs page
```

`forward.mjs` is separate because BizHawk's own HTTP calls freeze the game until the server replies.

**Supported:** English FireRed and LeafGreen, 1.0 and 1.1. ROM hacks are not supported.

## Set up

You need BizHawk 2.9 or newer and Node 18 or newer.

1. In the app, open **Pokémon Runs** and create a run.
2. Load the game in BizHawk, open **Tools > Lua Console**, and open `tracker.lua` from this folder.
3. In a terminal in this folder, run the tracker command from the run's **Stream setup** section.
   It contains a private key, so don't show it on stream.
4. In OBS, add a **Browser** source with the overlay link, 1920 x 1080.
5. Put your BizHawk capture below it in the source list, at position 480, 56 and size 1440 x 960
   (exactly 6x the GBA screen). Crop out BizHawk's menu and status bar.

Next time, repeat steps 2 and 3 with the same command.

## Good to know

- A run is tied to the first save file it sees. Start a new run for a new save.
- Connecting partway through a playthrough is fine: what you already have isn't logged as new.
- Reloading a save doesn't log team changes, and levels, areas and badges are logged once.
- Level-ups and new moves are in the run log but not in the overlay's feed.
- The Faints total counts from when tracking started. The other totals come from your save.
- Restart `tracker.lua` after loading a different game.

## Adding a game

1. Add a reader in `games/` with `detect()` and `read()` returning the same fields as `games/frlg.lua`,
   and list it in `tracker.lua`.
2. Describe the game in `GAMES` in `server/pokemonTracker.js`. The event log and overlay then work as they are,
   apart from a badge drawing per badge name in `client_admin/src/components/pokemonOverlay/KantoBadge.jsx`.

## Tests

- Reader: `lua games/frlg.test.lua` from this folder (Lua 5.4)
- Events: `node pokemonTracker.test.js` from `server/`

Game data in `server/data/gen3.json` and the memory addresses come from
[pret/pokefirered](https://github.com/pret/pokefirered).
