const test = require("node:test");
const assert = require("node:assert/strict");
const axios = require("axios");
const User = require("./models/User");
const SpotifyLog = require("./models/SpotifyLogs");
const { getRecentlyPlayed, syncRecentTracksForUser } = require("./controllers/spotifyController");

const images = [{ url: "large" }, { url: "medium" }, { url: "small" }];
const user = {
  _id: "u1",
  spotifyConnected: true,
  spotifyAccessToken: "test",
  spotifyTokenExpiresAt: new Date(Date.now() + 3600000),
};

// Runs GET /recently-played against stubbed models and returns the response plus the calls made.
const recentlyPlayed = async (t, row, limit, axiosGet) => {
  t.mock.method(User, "findById", async () => user);
  t.mock.method(SpotifyLog, "countDocuments", async () => 1);
  const chain = { sort: () => chain, skip: () => chain, limit: () => chain, lean: async () => [{ ...row }] };
  t.mock.method(SpotifyLog, "find", () => chain);
  const update = t.mock.method(SpotifyLog, "updateMany", async () => ({}));
  const get = t.mock.method(axios, "get", axiosGet);
  let body;
  const res = { status: () => res, json: (value) => (body = value) };
  await getRecentlyPlayed({ user: { id: "u1" }, query: { limit: String(limit) } }, res);
  return { body, update, get };
};
const found = async () => ({ data: { album: { images } } });

test("looks up and saves artwork missing from the last played track", async (t) => {
  const { body, update } = await recentlyPlayed(t, { trackId: "t1" }, 1, found);
  assert.equal(body.items[0].albumArtUrl, "medium");
  assert.deepEqual(update.mock.calls[0].arguments, [{ user: "u1", trackId: "t1" }, { albumArtUrl: "medium" }]);
});

test("does not call Spotify when artwork is known, known to be missing, or for full pages", async (t) => {
  for (const [row, limit] of [[{ albumArtUrl: "x" }, 1], [{ albumArtUrl: "" }, 1], [{}, 100]]) {
    const { get } = await recentlyPlayed(t, { trackId: "t1", ...row }, limit, found);
    assert.equal(get.mock.callCount(), 0);
    t.mock.restoreAll();
  }
});

test("still returns the track when the artwork lookup fails", async (t) => {
  t.mock.method(console, "error", () => {});
  const { body } = await recentlyPlayed(t, { trackId: "t1" }, 1, async () => {
    throw new Error("down");
  });
  assert.equal(body.success, true);
  assert.equal(body.items[0].trackId, "t1");
});

test("sync saves artwork with each track", async (t) => {
  t.mock.method(User, "findById", async () => user);
  t.mock.method(SpotifyLog, "findOne", () => ({ sort: async () => null }));
  const track = { id: "t1", name: "Song", artists: [{ name: "Artist" }], album: { name: "Album", images }, duration_ms: 1 };
  t.mock.method(axios, "get", async () => ({ data: { items: [{ track, played_at: "2026-01-01T00:00:00Z" }] } }));
  const insert = t.mock.method(SpotifyLog, "insertMany", async (rows) => rows);
  await syncRecentTracksForUser("u1");
  assert.equal(insert.mock.calls[0].arguments[0][0].albumArtUrl, "medium");
});
