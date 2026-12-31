const mongoose = require("mongoose");

// One phone or browser that asked for check-in reminders.
const PushSubscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    endpoint: { type: String, required: true, unique: true, maxlength: 2000 },
    keys: {
      p256dh: { type: String, required: true, maxlength: 200 },
      auth: { type: String, required: true, maxlength: 100 },
    },
    timeZone: { type: String, required: true },
    nextReminderAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("PushSubscription", PushSubscriptionSchema);
