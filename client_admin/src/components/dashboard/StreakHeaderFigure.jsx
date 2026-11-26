import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import CountUp from "../ui/CountUp";

// Seconds until the streak day rolls over at 00:00 America/New_York (matches the server's day boundary).
function secondsToNYMidnight() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, Number(p.value)])
  );
  return Math.max(86400 - (parts.hour * 3600 + parts.minute * 60 + parts.second), 0);
}

const formatClock = (secs) =>
  [Math.floor(secs / 3600), Math.floor((secs % 3600) / 60), secs % 60].map((v) => String(v).padStart(2, "0")).join(":");

export default function StreakHeaderFigure({ current = 0, best = 0, countedToday = true, loading, ticking, onCount }) {
  const [remaining, setRemaining] = useState(secondsToNYMidnight);

  useEffect(() => {
    const id = setInterval(() => setRemaining(secondsToNYMidnight()), 1000);
    return () => clearInterval(id);
  }, []);

  const streak = Math.max(0, Number(current) || 0);
  const longest = Math.max(streak, Number(best) || 0);
  const milestone = Math.floor(streak / 10) * 10 + 10;
  const progress = ((streak - (milestone - 10)) / 10) * 100;
  const isBest = streak > 0 && streak >= longest;
  const atRisk = !countedToday && remaining <= 3600;

  return (
    <section className="streak-figure" aria-label="Login streak">
      <div className="streak-figure__top">
        <div className="streak-figure__value">
          <span className="streak-figure__num">{loading ? "–" : <CountUp value={streak} />}</span>
          <span className="streak-figure__unit">day streak</span>
        </div>
        {countedToday ? (
          <span className="streak-figure__status">
            <Check size={14} strokeWidth={1.75} aria-hidden="true" /> Counted today
          </span>
        ) : (
          <button type="button" className="streak-figure__count" onClick={onCount} disabled={ticking || loading}>
            {ticking ? "Counting…" : "Count today"}
          </button>
        )}
      </div>

      <div className="streak-figure__meter" role="progressbar" aria-valuemin={0} aria-valuemax={10} aria-valuenow={streak - (milestone - 10)} aria-label={`Progress to day ${milestone}`}>
        <span style={{ transform: `scaleX(${progress / 100})` }} />
      </div>

      <div className="dashboard-meta streak-figure__meta">
        <span>{milestone - streak} to day {milestone}</span>
        <span>{isBest ? "Personal best" : `Best ${longest}`}</span>
        <span className={atRisk ? "is-risk" : undefined}>Resets in {formatClock(remaining)}</span>
      </div>
    </section>
  );
}
