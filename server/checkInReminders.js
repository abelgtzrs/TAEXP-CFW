const webpush = require("web-push");
const PushSubscription = require("./models/PushSubscription");

const REMINDER_MS = 8 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const QUIET_FROM = 22; // 10 PM, in the phone's time zone
const QUIET_UNTIL = 8; // 8 AM

// First moment at or after `date` that is outside quiet hours.
const afterQuietHours = (date, timeZone) => {
  const hourFormat = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" });
  const isQuiet = (time) => {
    const hour = Number(hourFormat.format(time));
    return hour >= QUIET_FROM || hour < QUIET_UNTIL;
  };
  let time = date.getTime();
  // Stepping by the minute keeps this right on days when the clocks change.
  while (isQuiet(time)) time = (Math.floor(time / MINUTE_MS) + 1) * MINUTE_MS;
  return new Date(time);
};

const nextReminder = (from, timeZone) => afterQuietHours(new Date(from.getTime() + REMINDER_MS), timeZone);

const isConfigured = () => Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

const sendDueReminders = async (now = new Date(), send = webpush.sendNotification) => {
  if (!isConfigured()) return;
  const due = await PushSubscription.find({ nextReminderAt: { $lte: now } }).lean();
  for (const sub of due) {
    // Can be quiet hours here if the server was asleep when the reminder was due.
    const allowedAt = afterQuietHours(now, sub.timeZone);
    const sendNow = allowedAt.getTime() === now.getTime();
    // Matching the old time means a check-in or a second server in the meantime wins, and nothing is sent twice.
    const claimed = await PushSubscription.findOneAndUpdate(
      { _id: sub._id, nextReminderAt: sub.nextReminderAt },
      { nextReminderAt: sendNow ? nextReminder(now, sub.timeZone) : allowedAt },
    );
    if (!claimed || !sendNow) continue;
    try {
      await send(
        { endpoint: sub.endpoint, keys: sub.keys },
        JSON.stringify({ title: "Time to check in", body: "It's been a while. Open The Abel Experience to check in." }),
        {
          TTL: REMINDER_MS / 1000,
          timeout: 10000,
          vapidDetails: {
            subject: process.env.VAPID_SUBJECT || "https://taexp-3-0.vercel.app",
            publicKey: process.env.VAPID_PUBLIC_KEY,
            privateKey: process.env.VAPID_PRIVATE_KEY,
          },
        },
      );
    } catch (error) {
      // 404/410: the phone removed the subscription.
      if (error.statusCode === 404 || error.statusCode === 410) await PushSubscription.deleteOne({ _id: sub._id });
      else console.error("[Reminders] Send failed:", error.statusCode || error.message);
    }
  }
};

module.exports = { afterQuietHours, nextReminder, isConfigured, sendDueReminders };
