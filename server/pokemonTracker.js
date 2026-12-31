// Turns game state snapshots into run events and overlay data. Readers in tools/pokemon-tracker only
// report the current state; everything that "happened" is worked out here by comparing snapshots.
const gen3 = require("./data/gen3.json");

const KANTO_BADGES = ["Boulder", "Cascade", "Thunder", "Rainbow", "Soul", "Marsh", "Volcano", "Earth"];

// To add a game: write its reader in tools/pokemon-tracker/games and describe it here.
const GAMES = {
  firered: { label: "FireRed", data: gen3, areas: gen3.frlgAreas, badges: KANTO_BADGES },
  leafgreen: { label: "LeafGreen", data: gen3, areas: gen3.frlgAreas, badges: KANTO_BADGES },
};

const EVENT_TYPES = [
  "started",
  "area",
  "caught",
  "obtained",
  "hatched",
  "level_up",
  "evolved",
  "move_learned",
  "team_change",
  "fainted",
  "whiteout",
  "badge",
  "champion",
];

// Too frequent for the on-stream feed; still in the run log.
const HIDDEN_ON_OVERLAY = ["level_up", "move_learned"];

const NATURES = [
  "Hardy", "Lonely", "Brave", "Adamant", "Naughty",
  "Bold", "Docile", "Relaxed", "Impish", "Lax",
  "Timid", "Hasty", "Serious", "Jolly", "Naive",
  "Modest", "Mild", "Quiet", "Bashful", "Rash",
  "Calm", "Gentle", "Sassy", "Careful", "Quirky",
];

// Order used by the games for stats and IVs. A nature raises one of the last five and lowers another.
const STATS = ["HP", "Atk", "Def", "Spe", "SpA", "SpD"];

const isShiny = ({ pid, otId }) => ((pid >>> 16) ^ (pid & 0xffff) ^ (otId >>> 16) ^ (otId & 0xffff)) < 8;

const getGender = (pid, ratio) => {
  if (ratio === 255) return null;
  if (ratio === 254) return "female";
  return (pid & 0xff) < ratio ? "female" : "male";
};

const getStatus = (status) => {
  if (status & 0x07) return "SLP";
  if (status & 0x88) return "PSN";
  if (status & 0x10) return "BRN";
  if (status & 0x20) return "FRZ";
  if (status & 0x40) return "PAR";
  return null;
};

const spritePath = (species, shiny) =>
  shiny ? `/pokemon/gen5ani_shiny/${species.shinySprite}.gif` : `/pokemon/gen5ani/${species.sprite}.gif`;

const describeMon = (mon, { data }) => {
  if (mon.isEgg) return { pid: mon.pid, isEgg: true, name: "Egg" };
  const species = data.species[mon.species];
  const shiny = isShiny(mon);
  // The games default the nickname to the species name in capitals.
  const nature = mon.pid % 25;
  const raised = 1 + Math.floor(nature / 5);
  const lowered = 1 + (nature % 5);
  const expForLevel = data.expForLevel[species.growth];
  const levelStart = expForLevel[mon.level];
  const nextLevel = expForLevel[mon.level + 1]; // undefined at Lv. 100
  const nicknamed = mon.nickname && mon.nickname !== species.name.toUpperCase();
  return {
    pid: mon.pid,
    name: nicknamed ? mon.nickname : species.name,
    species: species.name,
    types: species.types,
    gender: getGender(mon.pid, species.genderRatio),
    nature: NATURES[nature],
    ability: species.abilities[mon.abilitySlot] || species.abilities[0],
    item: data.items[mon.item] || null,
    moves: mon.moves.map((id, i) => {
      const { name, type, pp } = data.moves[id] || { name: "Unknown", type: "Normal", pp: 0 };
      const ppUps = (mon.ppUps >> (i * 2)) & 3;
      return { name, type, pp: mon.pp?.[i], maxPp: pp + Math.floor((pp * 20 * ppUps) / 100) };
    }),
    stats: STATS.map((name, i) => ({
      name,
      value: mon.stats?.[i],
      iv: mon.ivs?.[i],
      nature: raised === lowered ? null : i === raised ? "raised" : i === lowered ? "lowered" : null,
    })),
    // EXP can run ahead of the level for a moment while a level-up plays out.
    exp: nextLevel
      ? {
          gained: Math.min(Math.max(mon.exp ?? 0, levelStart), nextLevel) - levelStart,
          needed: nextLevel - levelStart,
        }
      : null,
    level: mon.level,
    hp: mon.hp,
    maxHp: mon.maxHp,
    status: getStatus(mon.status),
    shiny,
    sprite: spritePath(species, shiny),
  };
};

const isMon = (mon, { data }) =>
  Boolean(mon && Number.isInteger(mon.pid) && Number.isInteger(mon.otId) && data.species[mon.species]) &&
  [mon.level, mon.hp, mon.maxHp, mon.status, mon.item, mon.exp, mon.ppUps].every(Number.isInteger) &&
  [mon.moves, mon.pp, mon.ivs, mon.stats].every(Array.isArray);

// Running totals the game keeps itself.
const COUNTERS = ["money", "dexCaught", "dexSeen", "steps", "battles"];

const isSnapshot = (snap) => {
  const game = GAMES[snap?.game];
  return (
    Boolean(game) &&
    [snap.trainerId, snap.playTime, snap.area, snap.badges, ...COUNTERS.map((name) => snap[name])].every(Number.isInteger) &&
    Array.isArray(snap.party) &&
    snap.party.length <= 6 &&
    snap.party.every((mon) => isMon(mon, game)) &&
    (!snap.caught || isMon(snap.caught, game))
  );
};

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * Compares a snapshot with the previous one and with everything this run has already logged.
 * Returns the updated progress and the new events. Doesn't modify its inputs.
 */
function applySnapshot({ live: prev, progress: before }, snap) {
  const game = GAMES[snap.game];
  const area = game.areas[snap.area] || "";
  const events = [];
  const progress = structuredClone(before || { mons: {}, areas: [], badges: 0, champion: false });

  const log = (type, message, mon) =>
    events.push({
      type,
      message,
      sprite: mon && !mon.isEgg ? describeMon(mon, game).sprite : null,
      area,
      playTime: snap.playTime,
    });
  const name = (mon) => describeMon(mon, game).name;
  const speciesName = (id) => game.data.species[id].name;
  const at = area ? ` at ${area}` : "";
  const remember = (mon) => {
    progress.mons[mon.pid] = { species: mon.species, level: mon.level, moves: mon.moves, isEgg: Boolean(mon.isEgg) };
  };

  // First update of the run: record where it starts instead of logging everything as new.
  if (!before) {
    [...snap.party, snap.caught].filter(Boolean).forEach(remember);
    if (area) progress.areas.push(area);
    progress.badges = snap.badges;
    progress.champion = Boolean(snap.champion);
    const badgeCount = game.badges.filter((_, i) => snap.badges & (1 << i)).length;
    log("started", `Run started${at} with ${snap.party.length} Pokémon and ${plural(badgeCount, "badge")}`);
    return { progress, events };
  }

  if (area && !progress.areas.includes(area)) {
    progress.areas.push(area);
    log("area", `Reached ${area}`);
  }

  const newPids = new Set();
  if (snap.caught && !progress.mons[snap.caught.pid]) {
    newPids.add(snap.caught.pid);
    log("caught", `Caught ${speciesName(snap.caught.species)} (Lv. ${snap.caught.level})${at}`, snap.caught);
    remember(snap.caught);
  }

  for (const mon of snap.party) {
    const known = progress.mons[mon.pid];
    if (!known) {
      newPids.add(mon.pid);
      log("obtained", mon.isEgg ? `Received an Egg${at}` : `Obtained ${speciesName(mon.species)} (Lv. ${mon.level})${at}`, mon);
      remember(mon);
      continue;
    }
    if (mon.isEgg) continue;
    if (known.isEgg) {
      log("hatched", `${speciesName(mon.species)} hatched from an Egg${at}`, mon);
      remember(mon);
      continue;
    }
    if (mon.species !== known.species) {
      log("evolved", `${name(mon)} evolved from ${speciesName(known.species)} into ${speciesName(mon.species)}`, mon);
      known.species = mon.species;
    }
    if (mon.level > known.level) {
      log("level_up", `${name(mon)} grew to Lv. ${mon.level}`, mon);
      known.level = mon.level;
    }
    for (const move of mon.moves.filter((id) => !known.moves.includes(id))) {
      log("move_learned", `${name(mon)} learned ${game.data.moves[move]?.name || "a new move"}`, mon);
      known.moves = [...known.moves, move];
    }
  }

  // After reloading a save, differences from the previous snapshot aren't things that happened.
  const rewound = snap.playTime < prev.playTime;
  if (!rewound && snap.party.length) {
    const previous = new Map(prev.party.map((mon) => [mon.pid, mon]));
    const now = new Set(snap.party.map((mon) => mon.pid));

    for (const mon of prev.party.filter(({ pid }) => !now.has(pid))) log("team_change", `${name(mon)} left the team`, mon);
    for (const mon of snap.party) {
      const old = previous.get(mon.pid);
      if (!old && !newPids.has(mon.pid)) log("team_change", `${name(mon)} joined the team`, mon);
      if (old?.hp > 0 && mon.hp === 0 && !mon.isEgg) {
        progress.faints = (progress.faints || 0) + 1;
        log("fainted", `${name(mon)} fainted (Lv. ${mon.level})${at}`, mon);
      }
    }

    const canFight = (party) => party.some((mon) => !mon.isEgg && mon.hp > 0);
    if (canFight(prev.party) && !canFight(snap.party)) log("whiteout", `Whited out${at}`);
  }

  game.badges.forEach((badge, i) => {
    if (snap.badges & ~progress.badges & (1 << i)) log("badge", `Earned the ${badge} Badge`);
  });
  progress.badges |= snap.badges;

  if (snap.champion && !progress.champion) {
    progress.champion = true;
    log("champion", "Entered the Hall of Fame");
  }

  return { progress, events };
}

/** Everything the overlay shows apart from the event feed. */
function describeRun(run) {
  const game = GAMES[run.game];
  const base = { title: run.title, game: game?.label || null, trainerName: run.trainerName };
  if (!run.live) return { ...base, badges: [], playTime: 0, area: "", team: [], counters: null };
  return {
    ...base,
    badges: game.badges.map((name, i) => ({ name, earned: Boolean(run.live.badges & (1 << i)) })),
    playTime: run.live.playTime,
    area: game.areas[run.live.area] || "",
    counters: {
      ...Object.fromEntries(COUNTERS.map((name) => [name, run.live[name] ?? 0])),
      faints: run.progress?.faints || 0, // since tracking started
    },
    team: run.live.party.map((mon) => describeMon(mon, game)),
  };
}

module.exports = { EVENT_TYPES, HIDDEN_ON_OVERLAY, applySnapshot, describeRun, isSnapshot };
