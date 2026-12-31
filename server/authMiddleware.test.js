const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const { protect } = require("./middleware/authMiddleware");

process.env.JWT_SECRET = "test-only";
const run = async (token) => {
  const out = { next: false };
  const res = { status: (code) => ((out.status = code), res), json: (body) => ((out.body = body), res) };
  await protect({ headers: { authorization: `Bearer ${token}` } }, res, () => (out.next = true));
  return out;
};
const lookup = (t, result) => t.mock.method(User, "findById", () => ({ select: result }));
const good = () => jwt.sign({ id: "64b000000000000000000001" }, "test-only");

test("a database failure is a 503, so clients don't log out", async (t) => {
  lookup(t, async () => { throw new Error("buffering timed out"); });
  const out = await run(good());
  assert.equal(out.status, 503);
  assert.equal(out.next, false);
});

test("bad and expired tokens and deleted users are still 401", async (t) => {
  lookup(t, async () => null);
  assert.equal((await run("nonsense")).status, 401);
  assert.equal((await run(jwt.sign({ id: "1" }, "test-only", { expiresIn: -1 }))).status, 401);
  assert.equal((await run(jwt.sign({ id: "1" }, "wrong"))).status, 401);
  assert.equal((await run(good())).status, 401);
});

test("a valid token continues", async (t) => {
  lookup(t, async () => ({ _id: "1" }));
  assert.equal((await run(good())).next, true);
});
