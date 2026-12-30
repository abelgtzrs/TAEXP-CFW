import { useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import StreakHeaderFigure from "../dashboard/StreakHeaderFigure";
import { getStreakStatus, STREAK_EVENT, tickStreak } from "../../services/streakService";

// Login streak beside the profile picture; the flame is amber until today is counted. Opens a panel to count today and see the next milestone.
export default function SidebarStreak() {
  const { user, setUser } = useAuth();
  const [streak, setStreak] = useState({});
  const [open, setOpen] = useState(false);
  const [ticking, setTicking] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  // Fetch on mount and each time the panel opens; ticks anywhere update it via STREAK_EVENT.
  useEffect(() => {
    if (!user?._id) return;
    getStreakStatus()
      .then(setStreak)
      .catch((err) => console.error("Failed to load streak:", err));
  }, [user?._id, open]);

  useEffect(() => {
    const onStreak = (e) => setStreak((prev) => ({ ...prev, ...e.detail }));
    window.addEventListener(STREAK_EVENT, onStreak);
    return () => window.removeEventListener(STREAK_EVENT, onStreak);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const countToday = async () => {
    setTicking(true);
    try {
      await tickStreak(setUser);
    } catch (err) {
      console.error("Failed to tick streak:", err);
    } finally {
      setTicking(false);
    }
  };

  const days = streak.currentLoginStreak || 0;
  const due = streak.countedToday === false;

  return (
    <div ref={rootRef} className="sidebar-streak">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${days} day login streak${due ? ", today not counted yet" : ""}`}
        title={`${days} day streak${due ? ", count today" : ""}`}
        className="sidebar-streak-trigger"
      >
        <Flame size={18} strokeWidth={1.75} className={due ? "text-amber-400" : ""} aria-hidden="true" />
        <span className="sidebar-streak-count">{days}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Login streak" className="sidebar-streak-pop pop-enter">
          <StreakHeaderFigure
            current={streak.currentLoginStreak}
            best={streak.longestLoginStreak}
            countedToday={!due}
            loading={streak.currentLoginStreak === undefined}
            ticking={ticking}
            onCount={countToday}
          />
        </div>
      )}
    </div>
  );
}
