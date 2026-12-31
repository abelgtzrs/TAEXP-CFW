const assert = require("node:assert/strict");
const { applySnapshot, describeRun, isSnapshot } = require("./pokemonTracker");

const mon = (pid, changes = {}) => ({
  pid, otId: 0x12345678, species: 4, nickname: "CHARMANDER", level: 5, hp: 20, maxHp: 20, status: 0,
  item: 0, moves: [10, 45], abilitySlot: 0, isEgg: false,
  exp: 135, pp: [35, 40], ppUps: 0, ivs: [1, 2, 3, 4, 5, 6], stats: [20, 11, 10, 13, 12, 11], ...changes,
});
const snap = (changes = {}) => ({
  game: "firered", trainerId: 1, trainerName: "ABEL", playTime: 100, area: 88, badges: 0, champion: false,
  money: 3000, dexCaught: 1, dexSeen: 2, steps: 10, battles: 1,
  party: [mon(1000)], ...changes,
});

// Feeds snapshots in order and returns the messages logged by the last one.
const play = (...snaps) => {
  let run = { live: null, progress: null };
  let messages;
  for (const next of snaps) {
    assert.ok(isSnapshot(next));
    const { progress, events } = applySnapshot(run, next);
    run = { live: next, progress };
    messages = events.map((event) => event.message);
  }
  return messages;
};

assert.deepEqual(play(snap({ badges: 3 })), ["Run started at Pallet Town with 1 Pokémon and 2 badges"]);
assert.deepEqual(play(snap(), snap()), [], "an unchanged snapshot logs nothing");

// Gifts and catches. A catch isn't also reported as obtained or joining the team.
assert.deepEqual(play(snap({ party: [] }), snap()), ["Obtained Charmander (Lv. 5) at Pallet Town"]);
const pidgey = mon(2000, { species: 16, nickname: "PIDGEY", level: 3 });
const caught = snap({ area: 101, party: [mon(1000), pidgey], caught: pidgey });
assert.deepEqual(play(snap({ area: 101 }), caught), ["Caught Pidgey (Lv. 3) at Route 1"]);
assert.deepEqual(play(snap({ area: 101 }), { ...caught, party: [mon(1000)] }), ["Caught Pidgey (Lv. 3) at Route 1"]);
assert.deepEqual(play(snap({ area: 101 }), caught, caught), []);

// Growth
assert.deepEqual(play(snap(), snap({ party: [mon(1000, { species: 5, nickname: "Ember", level: 16, moves: [10, 52] })] })), [
  "Ember evolved from Charmander into Charmeleon",
  "Ember grew to Lv. 16",
  "Ember learned Ember",
]);
const egg = mon(3000, { species: 175, isEgg: true, hp: 10 });
assert.deepEqual(play(snap(), snap({ party: [mon(1000), egg] })), ["Received an Egg at Pallet Town"]);
assert.deepEqual(play(snap({ party: [mon(1000), egg] }), snap({ party: [mon(1000), { ...egg, isEgg: false }] })), [
  "Togepi hatched from an Egg at Pallet Town",
]);

// Team changes, faints and whiteouts
const pair = [mon(1000), pidgey];
assert.deepEqual(play(snap({ party: pair }), snap()), ["Pidgey left the team"]);
assert.deepEqual(play(snap({ party: pair }), snap(), snap({ party: pair })), ["Pidgey joined the team"]);
assert.deepEqual(play(snap({ party: pair }), snap({ party: [mon(1000, { hp: 0 }), pidgey] })), [
  "Charmander fainted (Lv. 5) at Pallet Town",
]);
assert.deepEqual(play(snap(), snap({ party: [mon(1000, { hp: 0 })] })), [
  "Charmander fainted (Lv. 5) at Pallet Town",
  "Whited out at Pallet Town",
]);

// Milestones happen once, even after going back. Route 4 has two area ids.
assert.deepEqual(play(snap(), snap({ badges: 1 })), ["Earned the Boulder Badge"]);
assert.deepEqual(play(snap(), snap({ badges: 1 }), snap(), snap({ badges: 1 })), []);
assert.deepEqual(play(snap(), snap({ champion: true })), ["Entered the Hall of Fame"]);
assert.deepEqual(play(snap(), snap({ area: 99 })), ["Reached Route 4"]);
assert.deepEqual(play(snap(), snap({ area: 99 }), snap({ area: 104 })), []);

// Reloading an earlier save isn't a team change, and regained levels aren't logged again.
const later = snap({ playTime: 200, party: [mon(1000, { level: 6 }), pidgey] });
assert.deepEqual(play(snap(), later, snap()), []);
assert.deepEqual(play(snap(), later, snap(), snap({ playTime: 150, party: [mon(1000, { level: 6 })] })), []);

// Display details
const overlay = describeRun({
  title: "Test", game: "firered",
  live: snap({ badges: 2, party: [mon(3, { otId: 3, ppUps: 2, nickname: "Blaze", status: 0x88, item: 139 }), egg] }),
});
assert.deepEqual(overlay.badges.slice(0, 2), [{ name: "Boulder", earned: false }, { name: "Cascade", earned: true }]);
const [lead, eggView] = overlay.team;
assert.deepEqual(
  [lead.name, lead.species, lead.gender, lead.nature, lead.ability, lead.item, lead.status, lead.shiny, lead.sprite],
  ["Blaze", "Charmander", "female", "Adamant", "Blaze", "Oran Berry", "PSN", true, "/pokemon/gen5ani_shiny/charmander.gif"]
);
assert.deepEqual(lead.moves, [
  { name: "Scratch", type: "Normal", pp: 35, maxPp: 49 },
  { name: "Growl", type: "Normal", pp: 40, maxPp: 40 },
]);
assert.deepEqual(lead.exp, { gained: 0, needed: 44 }); // Medium Slow: 135 at Lv. 5, 179 at Lv. 6
assert.deepEqual(lead.stats[1], { name: "Atk", value: 11, iv: 2, nature: "raised" });
assert.equal(lead.stats[4].nature, "lowered");
assert.deepEqual(overlay.counters, { money: 3000, dexCaught: 1, dexSeen: 2, steps: 10, battles: 1, faints: 0 });
assert.equal(eggView.name, "Egg", "an Egg doesn't reveal its species");

assert.equal(isSnapshot({}), false);
assert.equal(isSnapshot(snap({ game: "ruby" })), false);
assert.equal(isSnapshot(snap({ party: [mon(1, { species: 9999 })] })), false);

console.log("pokemonTracker tests passed");
