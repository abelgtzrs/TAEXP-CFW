import { useEffect, useState } from "react";
import { Bell, BellRing } from "lucide-react";
import { checkIn, remindersOn, turnOffReminders, turnOnReminders } from "../../services/reminderService";
import { emitToast } from "../../utils/toastBus";

// Opening or returning to the app on any device is a check-in. The switch itself is only for phones.
export default function CheckInReminders({ showSwitch }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) checkIn().catch((err) => console.error("Check-in failed:", err));
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    remindersOn().then(setOn, () => {});
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (!showSwitch) return null;

  const toggle = async () => {
    setBusy(true);
    try {
      await (on ? turnOffReminders() : turnOnReminders());
      setOn(!on);
      if (!on) emitToast({ title: "Reminders on", message: "Every 8 hours, quiet 10 PM–8 AM" });
    } catch (error) {
      emitToast({ title: "Reminders not changed", message: error.response?.data?.message || error.message });
    } finally {
      setBusy(false);
    }
  };

  const Icon = on ? BellRing : Bell;
  return (
    <button type="button" role="switch" aria-checked={on} disabled={busy} onClick={toggle} className="sidebar-row">
      <Icon size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
      <span className="ml-2.5 flex-1 text-left">Check-in reminders</span>
      <span aria-hidden="true">{busy ? "…" : on ? "On" : "Off"}</span>
    </button>
  );
}
