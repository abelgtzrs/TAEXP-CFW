import test from "node:test";
import assert from "node:assert/strict";
import { getLyricStats, groupSongsByAlbum } from "./strokesLyrics.js";

test("counts lines and characters for every line break style", () => {
  for (const br of ["\n", "\r\n", "\\n", "/n"]) {
    const stats = getLyricStats(`one two${br}${br} three${br}`);
    assert.deepEqual(stats.lines, [{ text: "one two", chars: 7 }, { text: "three", chars: 5 }]);
    assert.equal(stats.totalChars, 12);
    assert.equal(stats.avgChars, 6);
  }
  assert.deepEqual(getLyricStats(""), { lines: [], totalChars: 0, avgChars: 0 });
});

test("groups songs under albums, keeps orphans, and searches", () => {
  const albums = [{ _id: "a", name: "First" }, { _id: "b", name: "Second" }];
  const songs = [
    { _id: "1", title: "Alpha", album: { _id: "a" }, lyrics: ["red line"] },
    { _id: "2", title: "Beta", album: { _id: "a" }, lyrics: ["blue line"] },
    { _id: "3", title: "Gamma", album: null },
  ];
  const ids = (search) => groupSongsByAlbum(albums, songs, search).map((g) => [g.album?._id, g.songs.map((s) => s._id)]);
  assert.deepEqual(ids(""), [["a", ["1", "2"]], ["b", []], [undefined, ["3"]]]);
  assert.deepEqual(ids("blue"), [["a", ["2"]]]);
  assert.deepEqual(ids("first"), [["a", ["1", "2"]]]);
  assert.deepEqual(ids("gamma"), [[undefined, ["3"]]]);
  assert.deepEqual(ids("zzz"), []);
});
