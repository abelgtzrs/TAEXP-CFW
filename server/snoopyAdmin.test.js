const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const auth = require("./middleware/authMiddleware");
auth.protect = (req, res, next) => next();
auth.authorize = () => (req, res, next) => next();
const SnoopyArtBase = require("./models/SnoopyArtBase");
const SnoopyCollection = require("./models/SnoopyCollection");
const router = require("./routes/snoopyAdminRoutes");

const ID = "64b000000000000000000001";
const app = express().use(express.json()).use("/s", router);
let server;
let base;
test.before(() => new Promise((done) => (server = app.listen(0, () => ((base = `http://127.0.0.1:${server.address().port}/s`), done())))));
test.after(() => server.close());
const send = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
};

test("same-named parallel uploads retry with a fresh ID", async (t) => {
  const taken = new Set();
  t.mock.method(SnoopyArtBase, "findOne", async ({ snoopyId }) => taken.has(snoopyId) || null);
  t.mock.method(SnoopyArtBase, "create", async (doc) => {
    if (taken.has(doc.snoopyId)) throw Object.assign(new Error("dup"), { code: 11000 });
    taken.add(doc.snoopyId);
    return doc;
  });
  const results = await Promise.all([1, 2, 3].map(() => send("POST", "", { name: "Joe Cool", imageUrl: "/x.png" })));
  assert.deepEqual(results.map((r) => r.status), [201, 201, 201]);
  assert.deepEqual([...taken].sort(), ["joe-cool", "joe-cool-2", "joe-cool-3"]);
});

test("bulk move checks the collection and the IDs", async (t) => {
  const update = t.mock.method(SnoopyArtBase, "updateMany", async () => ({ matchedCount: 1 }));
  const exists = t.mock.method(SnoopyCollection, "exists", async () => null);
  assert.equal((await send("PATCH", "", { ids: [ID], snoopyCollection: ID })).status, 400);
  assert.equal((await send("PATCH", "", { ids: [], snoopyCollection: null })).status, 400);
  assert.equal((await send("PATCH", "", { ids: [{ $ne: null }], rarity: "rare" })).status, 400);
  assert.equal((await send("PATCH", "", { ids: [ID] })).status, 400);
  assert.equal(update.mock.callCount(), 0);
  exists.mock.mockImplementation(async () => ({ _id: ID }));
  assert.equal((await send("PATCH", "", { ids: [ID], snoopyCollection: ID })).status, 200);
  assert.equal((await send("PATCH", "", { ids: [ID], snoopyCollection: null })).status, 200);
  assert.deepEqual(update.mock.calls.map((c) => c.arguments[1]), [{ snoopyCollection: ID }, { snoopyCollection: null }]);
});

test("deleting a collection keeps its Snoopys", async (t) => {
  t.mock.method(SnoopyCollection, "findById", async () => ({ _id: ID }));
  t.mock.method(SnoopyCollection, "deleteOne", async () => ({}));
  const removed = t.mock.method(SnoopyArtBase, "findByIdAndDelete", async () => ({}));
  const update = t.mock.method(SnoopyArtBase, "updateMany", async () => ({}));
  assert.equal((await send("DELETE", `/collections/${ID}`)).status, 200);
  assert.deepEqual(update.mock.calls[0].arguments, [{ snoopyCollection: ID }, { snoopyCollection: null }]);
  assert.equal(removed.mock.callCount(), 0);
});

test("duplicate collection names and rejected files answer with a readable reason", async (t) => {
  t.mock.method(SnoopyCollection, "create", async () => {
    throw Object.assign(new Error("dup"), { code: 11000 });
  });
  const dup = await send("POST", "/collections", { name: "Holidays" });
  assert.deepEqual([dup.status, dup.body.message], [409, "That name is already in use"]);

  const form = new FormData();
  form.append("image", new Blob(["x"], { type: "text/plain" }), "note.txt");
  const res = await fetch(`${base}/upload-image`, { method: "POST", body: form });
  assert.equal(res.status, 400);
  assert.match((await res.json()).message, /Only image files/);
});
