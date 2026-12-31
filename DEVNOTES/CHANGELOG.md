# Changelog

## 4.2.0 - 2026-12-31

Minor bump: larger feature change.

- Redesigned the Pokémon overlay: a large card for the lead Pokémon, panels colored by type, sharper sprites and a condensed font.
- Added to the lead card: EXP to the next level, stats, IVs, nature effects, ability, and PP with each move's type.
- Added to the rest of the team: PP and move types, and nature alongside the held item.
- Added run totals to the top bar: Pokédex caught and seen, battles, faints, steps and money.
- The tracker sends more data, so update `tools/pokemon-tracker` together with the server.

## 4.1.0 - 2026-12-30

Minor bump: new feature.

- Added a Pokémon stream overlay (`/overlay/:overlayKey`) for OBS with live team, badges, location, playtime and recent events.
- Added the Pokémon Runs page (`/admin/pokemon-runs`) to create runs, copy stream links and browse each run's log.
- Added automatic run logging: catches, gifts and trades, hatches, evolutions, level-ups, new moves, team changes, faints,
  whiteouts, badges, new areas and the Hall of Fame.
- Added a BizHawk tracker for FireRed and LeafGreen. Setup: [tools/pokemon-tracker/README.md](../tools/pokemon-tracker/README.md).
