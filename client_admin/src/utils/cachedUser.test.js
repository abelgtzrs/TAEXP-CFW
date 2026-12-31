import test from "node:test";
import assert from "node:assert/strict";
import { clearCachedUser, readCachedUser, writeCachedUser } from "./cachedUser.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
};

test("keeps the profile but not the banner or credentials", () => {
  writeCachedUser({ _id: "1", role: "admin", bannerImage: "data:x", spotifyAccessToken: "a", spotifyRefreshToken: "b", plaidAccessToken: "c", plaidItemId: "d", password: "e" });
  assert.deepEqual(readCachedUser(), { _id: "1", role: "admin" });
  clearCachedUser();
  assert.equal(readCachedUser(), null);
});

test("survives a damaged copy and full storage", () => {
  store.set("tae.cachedUser", "{oops");
  assert.equal(readCachedUser(), null);
  localStorage.setItem = () => { throw new Error("quota"); };
  assert.doesNotThrow(() => writeCachedUser({ _id: "1" }));
});
