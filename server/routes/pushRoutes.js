const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const PushSubscription = require("../models/PushSubscription");
const { isConfigured, nextReminder } = require("../checkInReminders");

// The server posts to these URLs, so only accept the browsers' real push services.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const isPushEndpoint = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
};
const isTimeZone = (value) => {
  try {
    return typeof value === "string" && Boolean(new Intl.DateTimeFormat("en-US", { timeZone: value }));
  } catch {
    return false;
  }
};
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (error) {
    console.error("Push route error:", error.message);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

router.use(protect);

router.get("/key", (req, res) => {
  if (!isConfigured()) {
    return res.status(503).json({ success: false, message: "Not set up on the server yet" });
  }
  res.json({ success: true, data: process.env.VAPID_PUBLIC_KEY });
});

router.post(
  "/subscriptions",
  handle(async (req, res) => {
    const { subscription, timeZone } = req.body || {};
    const { endpoint, keys } = subscription || {};
    if (
      typeof endpoint !== "string" ||
      !isPushEndpoint(endpoint) ||
      typeof keys?.p256dh !== "string" ||
      typeof keys?.auth !== "string" ||
      !isTimeZone(timeZone)
    ) {
      return res.status(400).json({ success: false, message: "Invalid subscription." });
    }
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        user: req.user._id,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
        timeZone,
        nextReminderAt: nextReminder(new Date(), timeZone),
      },
      { upsert: true, runValidators: true },
    );
    res.status(201).json({ success: true });
  }),
);

router.delete(
  "/subscriptions",
  handle(async (req, res) => {
    await PushSubscription.deleteOne({ endpoint: String(req.body?.endpoint), user: req.user._id });
    res.json({ success: true });
  }),
);

// Opening the app anywhere restarts the timer on all of the user's phones.
router.post(
  "/check-in",
  handle(async (req, res) => {
    const now = new Date();
    const subs = await PushSubscription.find({ user: req.user._id }).select("timeZone").lean();
    await Promise.all(
      subs.map((sub) =>
        PushSubscription.updateOne({ _id: sub._id }, { nextReminderAt: nextReminder(now, sub.timeZone) }),
      ),
    );
    res.json({ success: true });
  }),
);

module.exports = router;
