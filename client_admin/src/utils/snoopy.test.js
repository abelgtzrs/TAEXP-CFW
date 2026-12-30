import test from "node:test";
import assert from "node:assert/strict";
import { groupOwnedSnoopys, imageFileError, nameFromFile } from "./snoopy.js";

test("turns file names into readable names", () => {
  assert.equal(nameFromFile("joe_cool-2.png"), "Joe Cool 2");
  assert.equal(nameFromFile("Snoopy's  nap.v2.JPG"), "Snoopy's Nap.v2");
  assert.equal(nameFromFile("élan.webp"), "Élan");
});

test("rejects files the server would refuse", () => {
  assert.equal(imageFileError({ name: "a.PNG", size: 10 }), "");
  assert.match(imageFileError({ name: "a.svg", size: 10 }), /JPG/);
  assert.match(imageFileError({ name: "a.png", size: 9 * 1024 * 1024 }), /8 MB/);
});

test("groups owned Snoopys, keeping unowned collections and orphans", () => {
  const own = (id, snoopyCollection) => ({ _id: id, snoopyArtBase: { snoopyCollection } });
  const groups = groupOwnedSnoopys(
    [own("1", "a"), own("2", null), own("3", "deleted"), { _id: "4", snoopyArtBase: null }],
    [{ _id: "a", name: "A", total: 2 }, { _id: "b", name: "B", total: 1 }, { _id: "c", name: "C", total: 0 }],
  );
  assert.deepEqual(groups.map((g) => [g._id, g.items.map((i) => i._id)]), [["a", ["1"]], ["b", []], ["unsorted", ["2", "3"]]]);
});
