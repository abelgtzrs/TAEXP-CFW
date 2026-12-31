const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const auth = require("./middleware/authMiddleware");
auth.protect = (req, res, next) => ((req.user = { _id: "64b000000000000000000001" }), next());
const PushSubscription = require("./models/PushSubscription");
const { nextReminder, sendDueReminders } = require("./checkInReminders");

const NY = "America/New_York";
const next = (iso) => nextReminder(new Date(iso), NY).toISOString();

test("reminds 8 hours later, holding anything from 10 PM to 8 AM until 8 AM", () => {
  assert.equal(next("2026-07-01T09:00:00-04:00"), "2026-07-01T21:00:00.000Z"); // 9 AM -> 5 PM
  assert.equal(next("2026-07-01T13:59:00-04:00"), "2026-07-02T01:59:00.000Z"); // -> 9:59 PM
  assert.equal(next("2026-07-01T14:00:00-04:00"), "2026-07-02T12:00:00.000Z"); // 10 PM -> 8 AM
  assert.equal(next("2026-07-01T23:30:20-04:00"), "2026-07-02T12:00:00.000Z"); // 7:30 AM -> 8 AM
  assert.equal(next("2026-10-31T18:00:00-04:00"), "2026-11-01T13:00:00.000Z"); // clocks go back overnight
});

const setup = (t, { claimed = true, sendError } = {}) => {
  process.env.VAPID_PUBLIC_KEY = "pub";
  process.env.VAPID_PRIVATE_KEY = "priv";
  t.after(() => { delete process.env.VAPID_PUBLIC_KEY; delete process.env.VAPID_PRIVATE_KEY; });
  const sub = { _id: "s1", endpoint: "https://fcm.googleapis.com/x", keys: {}, timeZone: NY, nextReminderAt: new Date(0) };
  t.mock.method(PushSubscription, "find", () => ({ lean: async () => [sub] }));
  return {
    claim: t.mock.method(PushSubscription, "findOneAndUpdate", async () => (claimed ? sub : null)),
    remove: t.mock.method(PushSubscription, "deleteOne", async () => ({})),
    send: t.mock.fn(async () => { if (sendError) throw sendError; }),
  };
};
const NOON = new Date("2026-07-01T16:00:00Z");

test("sends once and schedules the next", async (t) => {
  const m = setup(t);
  await sendDueReminders(NOON, m.send);
  assert.equal(m.send.mock.callCount(), 1);
  assert.equal(m.claim.mock.calls[0].arguments[1].nextReminderAt.toISOString(), "2026-07-02T00:00:00.000Z");
});

test("stays quiet at night even when running late", async (t) => {
  const m = setup(t);
  await sendDueReminders(new Date("2026-07-02T06:00:00Z"), m.send); // 2 AM
  assert.equal(m.send.mock.callCount(), 0);
  assert.equal(m.claim.mock.calls[0].arguments[1].nextReminderAt.toISOString(), "2026-07-02T12:00:00.000Z");
});

test("skips one that was just checked in, and forgets removed phones", async (t) => {
  const late = setup(t, { claimed: false });
  await sendDueReminders(NOON, late.send);
  assert.equal(late.send.mock.callCount(), 0);
  t.mock.restoreAll();
  const gone = setup(t, { sendError: Object.assign(new Error("gone"), { statusCode: 410 }) });
  await sendDueReminders(NOON, gone.send);
  assert.equal(gone.remove.mock.callCount(), 1);
});

test("only accepts real push services", async (t) => {
  const save = t.mock.method(PushSubscription, "findOneAndUpdate", async () => ({}));
  const app = express().use(express.json()).use("/p", require("./routes/pushRoutes"));
  const server = await new Promise((done) => { const s = app.listen(0, () => done(s)); });
  t.after(() => server.close());
  const post = async (endpoint, timeZone = NY) =>
    (await fetch(`http://127.0.0.1:${server.address().port}/p/subscriptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: { endpoint, keys: { p256dh: "a", auth: "b" } }, timeZone }),
    })).status;
  for (const bad of ["http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.test/x", "nope"]) {
    assert.equal(await post(bad), 400, bad);
  }
  assert.equal(await post("https://web.push.apple.com/x", "Mars/Base"), 400);
  assert.equal(save.mock.callCount(), 0);
  assert.equal(await post("https://web.push.apple.com/x"), 201);
});
