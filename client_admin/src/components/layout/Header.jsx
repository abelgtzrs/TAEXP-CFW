import {
  CalendarDays,
  Search,
  FileText,
  Save,
  History,
  Trash2,
  Target,
  Plus,
  Hash,
  Check,
  X,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { Link, useLocation } from "react-router-dom";
import ClockWidget from "../dashboard/ClockWidget";
import CalendarWidget from "../dashboard/CalendarWidget";
import PokemonPopover from "./components/PokemonPopover";
import {
  listDates,
  getHistory,
  getLatest,
  saveDraft,
  deleteVersion,
  formatDate,
} from "../../services/dailyDraftsService";

const Header = ({ forcedHeight }) => {
  const { user } = useAuth();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calendarHoverTimer = useRef(null);
  const [dailyOpen, setDailyOpen] = useState(false);
  const { pathname } = useLocation();
  // The bottom nav stays usable behind the drafts dialog, so close it on navigation.
  useEffect(() => setDailyOpen(false), [pathname]);
  const [headerCalendarOpen, setHeaderCalendarOpen] = useState(false);
  const [dailyDateStr, setDailyDateStr] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [dailyContent, setDailyContent] = useState("");
  const [dailyHistory, setDailyHistory] = useState([]);
  const [dailyAllDates, setDailyAllDates] = useState([]);
  const [clockPreview, setClockPreview] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  );
  const [goalProgress, setGoalProgress] = useState(0);
  const [goals, setGoals] = useState([]);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const goalsHoverTimer = useRef(null);
  const [customIncrement, setCustomIncrement] = useState({ index: null, val: "" });
  const headerCalendarRef = useRef(null);

  // Construct the base URL for the server to correctly resolve image paths
  const serverBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").split("/api")[0];

  useEffect(() => {
    // Basic goal fetch for header summary
    const fetchGoalProgress = async () => {
      try {
        const res = await api.get("/users/me/goals");
        const userGoals = res.data.data || [];
        setGoals(userGoals);
        if (userGoals.length > 0) {
          const totalPct = userGoals.reduce((acc, g) => acc + Math.min(g.current / g.target, 1), 0);
          setGoalProgress(Math.round((totalPct / userGoals.length) * 100));
        } else {
          setGoalProgress(0);
        }
      } catch (_err) {
        return;
      }
    };
    fetchGoalProgress();
  }, [goalsOpen]); // Re-fetch when opened to ensure fresh data

  const handleUpdateGoal = async (index, amountToAdd) => {
    const add = Number(amountToAdd);
    if (isNaN(add) || add <= 0) return;

    const updatedGoals = [...goals];
    const goal = updatedGoals[index];

    if (goal.current < goal.target) {
      goal.current = Math.min(Number(goal.current) + add, Number(goal.target));
      setGoals(updatedGoals); // Optimistic key update

      // Recalculate global header progress
      const totalPct = updatedGoals.reduce((acc, g) => acc + Math.min(g.current / g.target, 1), 0);
      setGoalProgress(Math.round((totalPct / updatedGoals.length) * 100));

      try {
        const res = await api.put("/users/me/goals", { goals: updatedGoals });
        setGoals(res.data.data || updatedGoals);
      } catch (err) {
        console.error("Failed to update goal increment", err);
      }
    }
  };

  // --- Daily Drafts helpers ---
  const refreshDaily = () => {
    setDailyAllDates(listDates());
    setDailyHistory(getHistory(dailyDateStr));
    const latest = getLatest(dailyDateStr);
    setDailyContent(latest ? latest.content : "");
  };
  useEffect(() => {
    if (dailyOpen) refreshDaily();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyDateStr, dailyOpen]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockPreview(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!headerCalendarOpen) return;

    const onDocClick = (e) => {
      if (headerCalendarRef.current && !headerCalendarRef.current.contains(e.target)) {
        setHeaderCalendarOpen(false);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") setHeaderCalendarOpen(false);
    };

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [headerCalendarOpen]);

  // Close Daily Drafts on Escape when modal is open
  useEffect(() => {
    if (!dailyOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setDailyOpen(false);
      if (e.key === "ArrowLeft") setDailyDateStr((s) => offsetDateStr(s, -1));
      if (e.key === "ArrowRight") setDailyDateStr((s) => offsetDateStr(s, 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dailyOpen]);

  const offsetDateStr = (dateStr, delta) => {
    try {
      const d = new Date(`${dateStr}T00:00:00`);
      if (isNaN(d.getTime())) throw new Error("Invalid date");
      d.setDate(d.getDate() + delta);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return dateStr;
    }
  };

  // Keep header compact; Pokémon now render inside a popover
  const computedHeight = forcedHeight ? forcedHeight : 48;
  return (
    <header
      className="relative bg-surface/90 backdrop-blur-xl border-b border-white/[0.07] px-3 py-1.5 flex items-center sticky top-0 z-40 transition-[height] duration-200 ease-out"
      style={{ height: computedHeight }}
    >
      {/* Clock */}
      <div className="flex items-center">
        <div
          className="relative mr-2"
          onMouseEnter={() => {
            if (calendarHoverTimer.current) {
              clearTimeout(calendarHoverTimer.current);
              calendarHoverTimer.current = null;
            }
            setCalendarOpen(true);
          }}
          onMouseLeave={() => {
            calendarHoverTimer.current = setTimeout(() => setCalendarOpen(false), 280);
          }}
        >
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen(true)}
            title="Open clock"
            className="flex min-h-[30px] items-center rounded-xl border border-white/15 bg-black/25 px-2.5 text-xs font-medium tabular-nums text-text-main hover:bg-white/10 transition-colors"
          >
            {clockPreview}
          </button>
          {calendarOpen && (
            <div
              role="dialog"
              aria-label="Clock"
              className="pop-enter absolute left-0 top-full mt-2 z-50 w-[min(94vw,520px)]"
              onMouseEnter={() => {
                if (calendarHoverTimer.current) {
                  clearTimeout(calendarHoverTimer.current);
                  calendarHoverTimer.current = null;
                }
                setCalendarOpen(true);
              }}
              onMouseLeave={() => {
                calendarHoverTimer.current = setTimeout(() => setCalendarOpen(false), 280);
              }}
            >
              <div className="max-h-[78vh] overflow-auto rounded-xl border border-white/10 bg-surface shadow-2xl">
                <ClockWidget />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Actions, beside the clock. Popovers open rightwards, or span the header on phones. */}
      <div className="flex items-center gap-1">
        <div className="sm:relative" ref={headerCalendarRef}>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={headerCalendarOpen}
            onClick={() => setHeaderCalendarOpen((v) => !v)}
            title={headerCalendarOpen ? "Hide calendar" : "Show calendar"}
            className={`p-2 rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
              headerCalendarOpen
                ? "bg-primary/20 text-primary hover:bg-primary/30"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <CalendarDays size={16} />
          </button>
          {headerCalendarOpen && (
            <div role="dialog" aria-label="Calendar" className="pop-enter absolute inset-x-3 top-full mt-2 z-50 sm:inset-x-auto sm:left-0 sm:w-[520px]">
              <div className="rounded-xl bg-black/85 backdrop-blur-xl border border-white/15 shadow-2xl p-1 sm:p-2 max-h-[78vh] overflow-auto">
                <CalendarWidget />
              </div>
            </div>
          )}
        </div>
        {/* Daily Drafts modal trigger */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={dailyOpen}
            onClick={() => setDailyOpen((v) => !v)}
            onKeyDown={(e) => e.key === "Escape" && setDailyOpen(false)}
            title="Daily Drafts"
            className={`p-2 rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
              dailyOpen
                ? "bg-primary/20 text-primary hover:bg-primary/30"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <FileText size={16} />
          </button>
          {dailyOpen &&
            createPortal(
              <div className="fixed inset-x-0 top-0 bottom-[var(--bottom-nav-height,0px)] z-[1000] flex items-center justify-center">
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/60" onClick={() => setDailyOpen(false)} />
                {/* Modal */}
                <div className="relative w-[min(92vw,900px)] max-h-[80vh] overflow-auto rounded-xl bg-black/85 backdrop-blur-xl border border-white/15 shadow-2xl p-4">
                  {/* Header with date and navigation */}
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <button
                        className="px-3 py-1.5 rounded border text-sm text-white hover:bg-white/10"
                        style={{ borderColor: "var(--color-primary)" }}
                        onClick={() => setDailyDateStr((s) => offsetDateStr(s, -1))}
                        title="Previous day"
                      >
                        ◀
                      </button>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-300">Date</label>
                        <input
                          type="date"
                          className="rounded border px-2 py-1 text-sm bg-[var(--color-background)] text-text-main"
                          style={{ borderColor: "var(--color-primary)" }}
                          value={dailyDateStr}
                          onChange={(e) => setDailyDateStr(e.target.value)}
                        />
                        <button
                          className="px-3 py-1.5 rounded border text-sm text-white hover:bg-white/10"
                          style={{ borderColor: "var(--color-primary)" }}
                          onClick={() => {
                            const d = new Date();
                            const y = d.getFullYear();
                            const m = String(d.getMonth() + 1).padStart(2, "0");
                            const day = String(d.getDate()).padStart(2, "0");
                            setDailyDateStr(`${y}-${m}-${day}`);
                          }}
                          title="Jump to today"
                        >
                          Today
                        </button>
                      </div>
                      <button
                        className="px-3 py-1.5 rounded border text-sm text-white hover:bg-white/10"
                        style={{ borderColor: "var(--color-primary)" }}
                        onClick={() => setDailyDateStr((s) => offsetDateStr(s, 1))}
                        title="Next day"
                      >
                        ▶
                      </button>
                    </div>
                    <button
                      className="px-3 py-1.5 rounded border text-sm text-white hover:bg-white/10"
                      style={{ borderColor: "var(--color-primary)" }}
                      onClick={() => setDailyOpen(false)}
                      title="Close"
                    >
                      Close
                    </button>
                  </div>
                  {/* Body */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Editor */}
                    <div className="md:col-span-2">
                      <div className="text-sm text-gray-300 mb-2">Write today's draft and save versions.</div>
                      <textarea
                        value={dailyContent}
                        onChange={(e) => setDailyContent(e.target.value)}
                        rows={12}
                        className="w-full rounded border p-3 text-base bg-[var(--color-background)] text-text-main focus:outline-none"
                        style={{ borderColor: "var(--color-primary)" }}
                        placeholder="Draft today's events here..."
                      />
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          onClick={() => {
                            if (!dailyDateStr) return;
                            saveDraft(dailyDateStr, dailyContent || "");
                            refreshDaily();
                          }}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded border text-sm bg-primary/20 hover:bg-primary/30 text-white"
                          style={{ borderColor: "var(--color-primary)" }}
                        >
                          <Save className="w-4 h-4" /> Save New Version
                        </button>
                      </div>
                    </div>
                    {/* History / Other dates */}
                    <div>
                      <div className="text-sm text-gray-300 mb-2 flex items-center gap-2">
                        <History className="w-4 h-4 text-primary" /> {dailyHistory.length} version(s)
                      </div>
                      {dailyHistory.length === 0 ? (
                        <div className="text-sm text-gray-400 mb-2">No history for this date.</div>
                      ) : (
                        <ul className="space-y-2 max-h-[280px] overflow-auto pr-1">
                          {dailyHistory.map((v) => (
                            <li
                              key={v.ts}
                              className="rounded border p-2 text-sm"
                              style={{ borderColor: "var(--color-primary)" }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="text-gray-300">{new Date(v.ts).toLocaleString()}</div>
                                <div className="flex items-center gap-2">
                                  <button
                                    className="px-2 py-0.5 rounded border text-xs hover:bg-primary/20 text-white"
                                    style={{ borderColor: "var(--color-primary)" }}
                                    onClick={() => setDailyContent(v.content || "")}
                                  >
                                    Load
                                  </button>
                                  <button
                                    className="px-2 py-0.5 rounded border text-xs hover:bg-red-900/40 text-red-300"
                                    style={{ borderColor: "var(--color-primary)" }}
                                    onClick={() => {
                                      if (!confirm("Delete this version?")) return;
                                      deleteVersion(dailyDateStr, v.ts);
                                      refreshDaily();
                                    }}
                                  >
                                    <Trash2 className="inline-block w-3.5 h-3.5 mr-1" /> Delete
                                  </button>
                                </div>
                              </div>
                              <pre className="mt-1 text-xs whitespace-pre-wrap break-words text-white max-h-20 overflow-auto">
                                {v.content}
                              </pre>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-3">
                        <div className="text-sm text-gray-300 mb-1">Other dates</div>
                        {dailyAllDates.length === 0 ? (
                          <div className="text-sm text-gray-400">No saved drafts yet.</div>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-h-[120px] overflow-auto pr-1">
                            {dailyAllDates.map((d) => (
                              <button
                                key={d}
                                className={`px-2 py-0.5 rounded border text-xs hover:bg-primary/20 text-white ${
                                  d === dailyDateStr ? "bg-primary/10" : ""
                                }`}
                                style={{ borderColor: "var(--color-primary)" }}
                                onClick={() => setDailyDateStr(d)}
                                title={formatDate(d)}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>,
              document.body,
            )}
        </div>
        {/* Team toggle - Poké Ball icon with popover */}
        <PokemonPopover displayedPokemon={user?.displayedPokemon || []} serverBaseUrl={serverBaseUrl} />

        {/* Yearly Goals Tracker */}
        <div
          className="sm:relative"
          onMouseEnter={() => {
            if (goalsHoverTimer.current) {
              clearTimeout(goalsHoverTimer.current);
              goalsHoverTimer.current = null;
            }
            setGoalsOpen(true);
          }}
          onMouseLeave={() => {
            goalsHoverTimer.current = setTimeout(() => setGoalsOpen(false), 200);
          }}
        >
          <Link
            to="/goals"
            className="relative p-2 block rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-all duration-300 hover:scale-105 active:scale-95 group"
            title="Yearly Goals Tracker"
            onClick={() => setGoalsOpen(false)} // Close popover if navigating directly
          >
            <Target size={18} />
            {goalProgress > 0 && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-[8px] font-bold text-black border border-black shadow-sm group-hover:bg-emerald-400">
                {goalProgress < 100 ? goalProgress : "!"}
              </span>
            )}
          </Link>
          {goalsOpen && (
            <div
              role="dialog"
              aria-label="Yearly Goals"
              className="pop-enter absolute inset-x-3 top-full mt-2 z-50 sm:inset-x-auto sm:left-0 sm:w-[300px]"
              onMouseEnter={() => {
                if (goalsHoverTimer.current) {
                  clearTimeout(goalsHoverTimer.current);
                  goalsHoverTimer.current = null;
                }
                setGoalsOpen(true);
              }}
              onMouseLeave={() => {
                goalsHoverTimer.current = setTimeout(() => setGoalsOpen(false), 200);
              }}
            >
              <div className="rounded-xl bg-black/85 backdrop-blur-xl border border-white/15 shadow-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h3 className="font-bold text-white text-sm">Yearly Targets</h3>
                  <span className="text-xs text-emerald-400 font-medium">{goalProgress}% Overall</span>
                </div>
                {goals.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">No goals set yet.</div>
                ) : (
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/10">
                    {goals.map((g, i) => {
                      const pct = Math.min(100, Math.round((g.current / g.target) * 100));
                      const isCompleted = g.current >= g.target;
                      const isEditing = customIncrement.index === i;

                      return (
                        <div key={i} className="space-y-1 group/item">
                          <div className="flex justify-between text-xs items-center h-8">
                            <span className="text-white/90 truncate pr-2 flex-1 font-medium">{g.name}</span>
                            {isEditing ? (
                              <div
                                className="flex items-center gap-1 bg-black/60 rounded px-1.5 py-0.5 border border-white/20 animate-in fade-in zoom-in duration-200"
                                onClick={(e) => e.preventDefault()}
                              >
                                <input
                                  type="number"
                                  className="w-16 bg-transparent text-white text-right focus:outline-none text-sm appearance-none font-bold placeholder-white/20"
                                  value={customIncrement.val}
                                  onChange={(e) => setCustomIncrement((prev) => ({ ...prev, val: e.target.value }))}
                                  placeholder="Amt"
                                  autoFocus
                                  onClick={(e) => e.stopPropagation()}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleUpdateGoal(i, customIncrement.val);
                                      setCustomIncrement({ index: null, val: "" });
                                    }
                                  }}
                                />
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleUpdateGoal(i, customIncrement.val);
                                    setCustomIncrement({ index: null, val: "" });
                                  }}
                                  className="w-6 h-6 flex items-center justify-center text-emerald-400 hover:text-emerald-300 hover:bg-white/10 rounded"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setCustomIncrement({ index: null, val: "" });
                                  }}
                                  className="w-6 h-6 flex items-center justify-center text-red-400 hover:text-red-300 hover:bg-white/10 rounded"
                                >
                                  <X size={16} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-slate-400 text-[10px] font-mono tracking-tighter">
                                  {g.current}/{g.target}
                                </span>
                                {!isCompleted && (
                                  <div className="flex gap-1.5 opacity-0 group-hover/item:opacity-100 transition-all duration-200">
                                    <button
                                      onClick={(e) => {
                                        e.preventDefault();
                                        handleUpdateGoal(i, 1);
                                      }}
                                      className="w-7 h-7 flex items-center justify-center rounded-md bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500 hover:text-black hover:border-emerald-400 transition-all text-emerald-400 shadow-sm"
                                      title="Quick Add +1"
                                    >
                                      <Plus size={16} strokeWidth={2.5} />
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setCustomIncrement({ index: i, val: "" });
                                      }}
                                      className="w-7 h-7 flex items-center justify-center rounded-md bg-white/5 border border-white/10 hover:bg-blue-500 hover:text-white hover:border-blue-400 transition-all text-slate-400 shadow-sm"
                                      title="Add specific amount"
                                    >
                                      <Hash size={14} />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="pt-2 border-t border-white/10">
                  <Link
                    to="/goals"
                    className="block w-full text-center py-1.5 text-xs font-medium bg-white/5 hover:bg-white/10 text-white rounded transition-colors"
                  >
                    View All Goals
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Global Search Bar (hidden on very small screens) */}
      <div className="hidden xs:flex flex-1 mx-3">
        <div className="relative w-full max-w-md">
          <input
            type="search"
            placeholder="Search..."
            className="w-full bg-black/30 backdrop-blur-sm border border-white/20 text-white/90 placeholder-white/40 rounded-2xl py-2 pl-9 pr-4 focus:ring-2 focus:ring-primary/40 focus:border-primary/40 focus:outline-none transition-all duration-300 hover:bg-black/40 focus:bg-black/40 shadow-inner text-sm"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-white/50" />
          </div>
        </div>
      </div>
      {/* Pokémon sprites moved to popover above; no full-header overlay */}
    </header>
  );
};

export default Header;
