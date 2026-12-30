import { useEffect, useMemo, useRef, useState } from "react";
import CountUp from "../ui/CountUp";
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Database,
  Dumbbell,
  FileText,
  Flame,
  Goal,
  ListChecks,
  Music,
  Package,
  WalletCards,
  X,
} from "lucide-react";
// eslint-disable-next-line no-unused-vars -- used as <motion.span> / <motion.circle>
import { motion } from "framer-motion";
import { calculateOverallActivityScore } from "../../utils/profileStats";

const numberFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

const toNumber = (value) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
};

const formatNumber = (value) => numberFormatter.format(toNumber(value));
const formatPercent = (value) => `${Math.round(clamp(value))}%`;
const safePercent = (value, total) => (toNumber(total) > 0 ? clamp((toNumber(value) / toNumber(total)) * 100) : 0);

const aeroPanel = "pf-panel";
const aeroPanelInteractive = "pf-panel pf-panel-btn text-left";
const aeroCell = "pf-tile";
const aeroIcon =
  "inline-flex shrink-0 items-center justify-center rounded-[9px] bg-white/[0.04] ring-1 ring-inset ring-white/[0.07]";
const aeroText = "text-text-main";
const aeroMuted = "text-text-secondary";
const aeroFine = "text-text-secondary";
const aeroStatRow = "border-b border-white/[0.06] py-2 last:border-b-0";

const getGoalProgress = (goal) => {
  const target = toNumber(goal?.target);
  if (target <= 0) return 0;
  return clamp((toNumber(goal?.current) / target) * 100);
};

const getStatus = (score, reverse = false) => {
  const value = reverse ? 100 - score : score;
  if (value >= 70) return { label: "On track", color: "#34d399" };
  if (value >= 35) return { label: "Needs attention", color: "#f59e0b" };
  return { label: "Low activity", color: "#94a3b8" };
};

const ProgressBar = ({ value, color = "var(--pf-accent, var(--color-primary))" }) => (
  <div className="dash-meter w-full !h-[5px]">
    <span style={{ width: `${clamp(value)}%`, background: color }} />
  </div>
);

const ScoreRing = ({ value }) => {
  const r = 46;
  return (
    <div className="relative h-[124px] w-[124px] shrink-0">
      <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="54" cy="54" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" />
        <motion.circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          stroke="var(--pf-accent, var(--color-primary))"
          strokeWidth="7"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: clamp(value) / 100 }}
          transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[2rem] font-semibold tabular-nums tracking-[-0.03em] leading-none text-text-main">
          <CountUp value={Math.round(clamp(value))} duration={1.3} />
        </span>
        <span className="mt-1 text-[11px] text-text-secondary">of 100</span>
      </div>
    </div>
  );
};

const ViewButton = ({ active, children, icon, onClick, title }) => {
  const Icon = icon;

  return (
    <button
      type="button"
      role="tab"
      onClick={onClick}
      title={title}
      aria-selected={active}
      className={active ? "is-active" : ""}
    >
      {active && (
        <motion.span
          layoutId="stats-view-pill"
          className="pf-tab-pill"
          transition={{ type: "spring", stiffness: 480, damping: 40 }}
        />
      )}
      <Icon size={14} className="relative shrink-0" style={active ? { color: "var(--pf-accent)" } : undefined} />
      <span className="relative">{children}</span>
    </button>
  );
};

const StatInfoPopover = ({ info, onClose, popoverRef }) => {
  if (!info) return null;

  return (
    <div
      ref={popoverRef}
      className={`${aeroPanel} pf-pop fixed z-[70] w-[min(92vw,360px)] p-4`}
      style={{ left: info.x, top: info.y, transform: "translateX(-50%)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-medium ${aeroFine}`}>Statistic details</p>
          <h4 className={`mt-1 truncate text-lg font-semibold ${aeroText}`}>{info.title}</h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="dash-btn dash-btn-icon"
          aria-label="Close statistic details"
        >
          <X size={14} />
        </button>
      </div>

      <div className={`${aeroCell} mt-4 px-3 py-2`}>
        <p className={`text-xs ${aeroFine}`}>Value</p>
        <p className={`mt-1 tabular-nums text-2xl font-semibold ${aeroText}`}>{info.value}</p>
        {info.summary && <p className={`mt-1 text-xs leading-relaxed ${aeroMuted}`}>{info.summary}</p>}
      </div>

      {info.detail && <p className={`mt-4 text-sm leading-relaxed ${aeroMuted}`}>{info.detail}</p>}

      {(info.calculation || info.inputs?.length > 0) && (
        <div className={`${aeroCell} mt-4 p-3`}>
          {info.calculation && (
            <>
              <p className={`text-xs font-medium ${aeroFine}`}>Calculation</p>
              <p className="mt-1 text-sm leading-relaxed text-text-main">{info.calculation}</p>
            </>
          )}
          {info.inputs?.length > 0 && (
            <p className={`mt-2 tabular-nums text-xs ${aeroFine}`}>
              Uses: {info.inputs.join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const OverallCard = ({ group, onInfo }) => {
  const Icon = group.Icon;

  return (
    <div className={`${aeroPanel} p-4`}>
      <button
        type="button"
        onClick={(event) =>
          onInfo(event, {
            title: group.label,
            value: group.value,
            summary: group.summary,
            detail: group.detail,
            calculation: group.calculation,
            inputs: group.inputs,
          })
        }
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`${aeroIcon} h-10 w-10`} style={{ color: group.color }}>
            <Icon size={19} />
          </span>
          <div className="min-w-0">
            <p className={`text-sm font-bold ${aeroText}`}>{group.label}</p>
            <p className={`truncate text-xs ${aeroMuted}`}>{group.summary}</p>
          </div>
        </div>
        <p className={`tabular-nums text-2xl font-semibold leading-none ${aeroText}`}><CountUp value={group.value} /></p>
      </button>
      <div className="mt-4 grid grid-cols-2 gap-x-5">
        {group.stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={(event) =>
              onInfo(event, {
                title: `${group.label}: ${stat.label}`,
                value: stat.value,
                summary: stat.summary || group.summary,
                detail: stat.detail || group.detail,
                calculation: stat.calculation || group.calculation,
                inputs: stat.inputs || group.inputs,
              })
            }
            className={`${aeroStatRow} w-full text-left hover:bg-white/[0.03]`}
          >
            <p className={`truncate text-xs ${aeroFine}`}>{stat.label}</p>
            <p className={`mt-1 truncate tabular-nums text-sm font-bold ${aeroText}`}>{stat.value}</p>
          </button>
        ))}
      </div>
      {group.topItems?.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <p className={`mb-2 text-xs font-medium ${aeroFine}`}>{group.topLabel}</p>
          <div className="divide-y divide-white/10">
            {group.topItems.slice(0, 4).map((item, index) => (
              <button
                key={`${item.label}-${index}`}
                type="button"
                onClick={(event) =>
                  onInfo(event, {
                    title: item.label,
                    value: item.value,
                    summary: item.subLabel || group.topLabel,
                    detail: item.detail || group.detail,
                    calculation: item.calculation,
                    inputs: item.inputs || group.inputs,
                  })
                }
                className="flex w-full items-center justify-between gap-3 py-2 text-left first:pt-0 last:pb-0 hover:bg-white/[0.03]"
              >
                <div className="min-w-0">
                  <p className={`truncate text-xs font-semibold ${aeroText}`}>{item.label}</p>
                  {item.subLabel && <p className={`truncate text-[11px] ${aeroMuted}`}>{item.subLabel}</p>}
                </div>
                <p className="shrink-0 tabular-nums text-xs font-bold text-text-main">{item.value}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const OverallSection = ({ groups, onInfo }) => (
  <div className="space-y-3">
    <div>
      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-text-main">Totals</h3>
      <p className={`mt-0.5 text-sm ${aeroMuted}`}>Lifetime output by area. Select any number for how it is counted.</p>
    </div>
    <div className="grid gap-3 xl:grid-cols-2 2xl:grid-cols-3">
      {groups.map((group) => (
        <OverallCard key={group.id} group={group} onInfo={onInfo} />
      ))}
    </div>
  </div>
);

const RankedList = ({ list, onInfo }) => {
  const Icon = list.Icon;

  return (
    <div className={`${aeroPanel} p-4`}>
      <div className="mb-3 flex items-center gap-2">
        <span className={`${aeroIcon} h-8 w-8`} style={{ color: list.color }}>
          <Icon size={16} />
        </span>
        <div>
          <p className={`text-sm font-bold ${aeroText}`}>{list.label}</p>
          <p className={`text-xs ${aeroMuted}`}>{list.summary}</p>
        </div>
      </div>
      {list.items.length > 0 ? (
        <div className="space-y-2">
          {list.items.slice(0, 5).map((item, index) => (
            <button
              key={`${list.label}-${item.label}-${index}`}
              type="button"
              onClick={(event) =>
                onInfo(event, {
                  title: item.label,
                  value: item.value,
                  summary: item.subLabel || list.summary,
                  detail: item.detail || `${list.label} ranked by synced Spotify plays stored in this app.`,
                  calculation: item.calculation || "Grouped and sorted by play count from synced SpotifyLog records.",
                  inputs: item.inputs || ["musicStats.topArtists", "musicStats.topAlbums", "musicStats.topTracks"],
                })
              }
              className={`${aeroCell} grid w-full grid-cols-[24px_1fr_auto] items-center gap-3 px-3 py-2 text-left`}
            >
              <span className="tabular-nums text-xs text-text-secondary">{index + 1}</span>
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold ${aeroText}`}>{item.label}</p>
                {item.subLabel && <p className={`truncate text-xs ${aeroMuted}`}>{item.subLabel}</p>}
              </div>
              <p className="tabular-nums text-xs font-bold text-text-main">{item.value}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-[10px] border border-dashed border-white/10 px-3 py-6 text-center text-sm text-text-secondary">
          No synced data yet
        </div>
      )}
    </div>
  );
};

const RankedListsSection = ({ lists, onInfo }) => (
  <div className="grid gap-3 xl:grid-cols-3">
    {lists.map((list) => (
      <RankedList key={list.label} list={list} onInfo={onInfo} />
    ))}
  </div>
);

const SummaryCard = ({ item, active, onClick }) => {
  const Icon = item.Icon;
  const status = getStatus(item.score, item.reverseStatus);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${aeroPanelInteractive} p-4 ${active ? "is-active" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`${aeroIcon} h-9 w-9`} style={{ color: item.color }}>
          <Icon size={18} />
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.color }} />
          {status.label}
        </span>
      </div>
      <div className="mt-4">
        <p className={`text-sm font-semibold ${aeroMuted}`}>{item.label}</p>
        <p className={`mt-1 text-3xl font-semibold leading-none ${aeroText}`}>{item.value}</p>
        <p className={`mt-2 min-h-[2.25rem] text-xs leading-relaxed ${aeroMuted}`}>{item.summary}</p>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <ProgressBar value={item.score} color={item.color} />
        <span className="w-10 text-right tabular-nums text-xs text-text-secondary">{Math.round(item.score)}</span>
      </div>
    </button>
  );
};

const DetailPanel = ({ item }) => (
  <div className={`${aeroPanel} p-4`}>
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <p className={`text-xs font-medium ${aeroFine}`}>Selected metric</p>
        <h4 className={`mt-1 text-xl font-semibold ${aeroText}`}>{item.label}</h4>
        <p className={`mt-2 max-w-3xl text-sm leading-relaxed ${aeroMuted}`}>{item.detail}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
        <div className={`${aeroCell} px-3 py-2`}>
          <p className={`text-xs ${aeroFine}`}>Value</p>
          <p className={`tabular-nums text-lg font-bold ${aeroText}`}>{item.value}</p>
        </div>
        <div className={`${aeroCell} px-3 py-2`}>
          <p className={`text-xs ${aeroFine}`}>Score</p>
          <p className={`tabular-nums text-lg font-bold ${aeroText}`}>{Math.round(item.score)}</p>
        </div>
        <div className={`${aeroCell} px-3 py-2`}>
          <p className={`text-xs ${aeroFine}`}>Inputs</p>
          <p className={`tabular-nums text-lg font-bold ${aeroText}`}>{item.inputs.length}</p>
        </div>
      </div>
    </div>

    <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1.1fr]">
      <div className={`${aeroCell} p-3`}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className={`text-xs font-medium ${aeroFine}`}>Progress</p>
          <p className="tabular-nums text-xs text-text-secondary">{formatPercent(item.score)}</p>
        </div>
        <ProgressBar value={item.score} color={item.color} />
      </div>
      <div className={`${aeroCell} p-3`}>
        <p className={`text-xs font-medium ${aeroFine}`}>Calculation</p>
        <p className="mt-2 text-sm leading-relaxed text-text-main">{item.calculation}</p>
        <p className={`mt-2 tabular-nums text-xs ${aeroFine}`}>
          Uses: {item.inputs.join(", ")}
        </p>
      </div>
    </div>
  </div>
);

const BreakdownRow = ({ item, onSelect }) => {
  const Icon = item.Icon;
  const status = getStatus(item.score, item.reverseStatus);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`${aeroPanelInteractive} grid gap-3 p-3 md:grid-cols-[1fr_120px_1.3fr_24px]`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={`${aeroIcon} h-9 w-9`} style={{ color: item.color }}>
          <Icon size={17} />
        </span>
        <div className="min-w-0">
          <p className={`truncate text-sm font-bold ${aeroText}`}>{item.label}</p>
          <p className={`truncate text-xs ${aeroMuted}`}>{item.summary}</p>
        </div>
      </div>
      <div>
        <p className={`tabular-nums text-lg font-semibold leading-none ${aeroText}`}>{item.value}</p>
        <p className="mt-1 text-xs font-medium" style={{ color: status.color }}>
          {status.label}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <ProgressBar value={item.score} color={item.color} />
        <span className="w-9 text-right tabular-nums text-xs text-text-secondary">{Math.round(item.score)}</span>
      </div>
      <ChevronRight size={16} className="hidden self-center text-text-secondary md:block" />
    </button>
  );
};

const DataSourceView = ({ normalized, derived, acquisitionTypes, onInfo }) => (
  <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
    <div className={`${aeroPanel} p-4`}>
      <div className={`mb-3 flex items-center gap-2 text-xs font-medium ${aeroFine}`}>
        <Database size={13} />
        Source fields
      </div>
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(normalized).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={(event) =>
              onInfo(event, {
                title: key,
                value: typeof value === "number" ? formatNumber(value) : String(value),
                summary: "Normalized source field",
                detail:
                  "This is one normalized value derived from the dashboard stats API payload before the widget builds summaries.",
                inputs: [key],
              })
            }
            className={`${aeroCell} px-3 py-2 text-left`}
          >
            <p className={`truncate font-mono text-[11px] ${aeroFine}`}>{key}</p>
            <p className={`truncate tabular-nums text-sm font-bold ${aeroText}`}>
              {typeof value === "number" ? formatNumber(value) : String(value)}
            </p>
          </button>
        ))}
      </div>
    </div>
    <div className={`${aeroPanel} p-4`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className={`flex items-center gap-2 text-xs font-medium ${aeroFine}`}>
          <BarChart3 size={13} />
          Derived values
        </div>
        <span className="dash-tag">
          current payload
        </span>
      </div>
      <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-[10px] bg-black/25 p-3 tabular-nums text-xs leading-relaxed text-text-secondary">
        {JSON.stringify({ derived, acquisitionTypes }, null, 2)}
      </pre>
    </div>
  </div>
);

const UserStatsWidget = ({ stats = {} }) => {
  const [activeView, setActiveView] = useState("overview");
  const [selectedMetricId, setSelectedMetricId] = useState("taskCompletion");
  const [statPopover, setStatPopover] = useState(null);
  const statPopoverRef = useRef(null);
  useEffect(() => {
    if (!statPopover) return undefined;

    const handlePointerDown = (event) => {
      if (!statPopoverRef.current?.contains(event.target)) {
        setStatPopover(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [statPopover]);

  const model = useMemo(() => {
    const raw = stats || {};
    const taskStats = raw.taskStats || {};
    const musicStats = raw.musicStats || {};
    const volumeStats = raw.volumeStats || {};
    const workoutStats = raw.workoutStats || {};
    const bookStats = raw.bookStats || {};
    const allGoals = Array.isArray(raw.allGoals) ? raw.allGoals : [];
    const recentAcquisitions = Array.isArray(raw.recentAcquisitions) ? raw.recentAcquisitions : [];
    const goalFallback = raw.goals && typeof raw.goals === "object" ? Object.values(raw.goals).map(toNumber) : [];
    const completedGoals = allGoals.filter((goal) => getGoalProgress(goal) >= 100).length;
    const goalProgressAverage =
      allGoals.length > 0
        ? allGoals.reduce((sum, goal) => sum + getGoalProgress(goal), 0) / allGoals.length
        : goalFallback.length > 0
          ? goalFallback.reduce((sum, value) => sum + clamp(value), 0) / goalFallback.length
          : 0;

    const acquisitionTypes = recentAcquisitions.reduce((acc, item) => {
      const type = item?.type || "Unknown";
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    const normalized = {
      habitsCompleted: toNumber(raw.totalHabitsCompleted ?? raw.habitsCompleted ?? raw.habitsCompletedToday),
      totalWorkouts: toNumber(raw.totalWorkouts),
      workoutsThisWeek: toNumber(raw.workoutsThisWeek),
      booksFinished: toNumber(raw.booksFinished),
      collectibles: toNumber(raw.gachaPulls),
      currentStreak: toNumber(raw.activeStreaks),
      longestStreak: toNumber(raw.longestLoginStreak ?? raw.longestStreak),
      volumesPublished: toNumber(volumeStats.published ?? raw.volumesPublished),
      tasksCompletedToday: toNumber(raw.tasksCompletedToday),
      tasksPending: toNumber(raw.tasksPending),
      lifetimeTasks: toNumber(taskStats.total),
      lifetimeTasksCompleted: toNumber(taskStats.completed),
      lifetimeTasksTodo: toNumber(taskStats.todo),
      lifetimeTasksInProgress: toNumber(taskStats.inProgress),
      lifetimeUrgentTasks: toNumber(taskStats.urgent),
      lifetimeHighPriorityTasks: toNumber(taskStats.highPriority),
      totalSubtasks: toNumber(taskStats.totalSubtasks),
      completedSubtasks: toNumber(taskStats.completedSubtasks),
      musicConnected: Boolean(musicStats.connected),
      musicTotalTracks: toNumber(musicStats.totalTracks),
      musicTotalMinutes: toNumber(musicStats.totalMinutes),
      musicTotalHours: toNumber(musicStats.totalHours),
      musicTodayTracks: toNumber(musicStats.todayTracks),
      musicWeekTracks: toNumber(musicStats.weekTracks),
      musicMonthTracks: toNumber(musicStats.monthTracks),
      musicYearTracks: toNumber(musicStats.yearTracks),
      musicWeekMinutes: toNumber(musicStats.weekMinutes),
      musicMonthMinutes: toNumber(musicStats.monthMinutes),
      musicYearMinutes: toNumber(musicStats.yearMinutes),
      musicTopArtistName: musicStats.topArtist?.name || "None yet",
      musicTopArtistPlays: toNumber(musicStats.topArtist?.plays),
      totalVolumes: toNumber(volumeStats.total),
      draftVolumes: toNumber(volumeStats.drafts),
      archivedVolumes: toNumber(volumeStats.archived),
      volumeFavorites: toNumber(volumeStats.favorites),
      volumeRatings: toNumber(volumeStats.ratings),
      volumeAverageRating: toNumber(volumeStats.averageRating),
      volumeBlessings: toNumber(volumeStats.blessings),
      volumeBodyLines: toNumber(volumeStats.bodyLines),
      publishedVolumeBlessings: toNumber(volumeStats.publishedBlessings),
      publishedVolumeLines: toNumber(volumeStats.publishedBodyLines),
      workoutSessions: toNumber(workoutStats.sessions ?? raw.totalWorkouts),
      workoutDurationMinutes: toNumber(workoutStats.durationMinutes),
      workoutDurationHours: toNumber(workoutStats.durationHours),
      workoutAverageDuration: toNumber(workoutStats.averageDuration),
      workoutExercises: toNumber(workoutStats.exercises),
      workoutSets: toNumber(workoutStats.sets),
      workoutReps: toNumber(workoutStats.reps),
      workoutVolume: toNumber(workoutStats.volume),
      workoutCalories: toNumber(workoutStats.calories),
      workoutDistance: toNumber(workoutStats.distance),
      totalBooks: toNumber(bookStats.total),
      activeBooks: toNumber(bookStats.active),
      ownedBooks: toNumber(bookStats.owned),
      bookPagesRead: toNumber(bookStats.pagesRead),
      bookTotalPages: toNumber(bookStats.totalPages),
      bookPagesLeft: toNumber(bookStats.pagesLeft),
      bookCompletionRate: toNumber(bookStats.completionRate),
      bookRatings: toNumber(bookStats.ratings),
      bookAverageRating: toNumber(bookStats.averageRating),
      bookNotes: toNumber(bookStats.notes),
      bookPdfs: toNumber(bookStats.pdfs),
      totalBudget: toNumber(raw.totalBudget),
      activeGoals: toNumber(raw.activeGoals ?? allGoals.length),
      completedGoals,
      goalProgressAverage,
      recentAcquisitions: recentAcquisitions.length,
      collectionTypes: Object.keys(acquisitionTypes).length,
    };
    const musicTopArtists = Array.isArray(musicStats.topArtists) ? musicStats.topArtists : [];
    const musicTopAlbums = Array.isArray(musicStats.topAlbums) ? musicStats.topAlbums : [];
    const musicTopTracks = Array.isArray(musicStats.topTracks) ? musicStats.topTracks : [];
    const workoutFeelings = Array.isArray(workoutStats.feelings) ? workoutStats.feelings : [];

    const totalTasks = normalized.tasksCompletedToday + normalized.tasksPending;
    const taskCompletion = safePercent(normalized.tasksCompletedToday, totalTasks);
    const backlogShare = safePercent(normalized.tasksPending, Math.max(totalTasks, 1));
    const streakProgress = safePercent(normalized.currentStreak, Math.max(normalized.longestStreak, 1));
    const streakActivityScore = safePercent(Math.max(normalized.currentStreak - 1, 0), 6);
    const weeklyWorkoutShare = safePercent(normalized.workoutsThisWeek, Math.max(normalized.totalWorkouts, 7));
    const collectionDiversity = clamp((normalized.collectionTypes / 4) * 100);
    const readingScore = clamp(normalized.booksFinished * 8);
    const publishingScore = clamp(normalized.volumesPublished * 12);
    const budgetScore = clamp(Math.log10(normalized.totalBudget + 1) * 18);
    const lifetimeTaskCompletion = safePercent(normalized.lifetimeTasksCompleted, normalized.lifetimeTasks);
    const subtaskCompletion = safePercent(normalized.completedSubtasks, normalized.totalSubtasks);
    const musicRecentShare = safePercent(normalized.musicWeekTracks, normalized.musicTotalTracks);
    const musicListeningScore = clamp(Math.log10(normalized.musicTotalTracks + 1) * 22 + musicRecentShare * 0.35);
    const volumePublishRate = safePercent(normalized.volumesPublished, normalized.totalVolumes);
    const volumeEngagementScore = clamp(
      normalized.volumeFavorites * 4 + normalized.volumeRatings * 6 + normalized.volumeAverageRating * 12,
    );
    const workoutConsistencyScore = clamp(
      normalized.workoutsThisWeek * 18 + Math.log10(normalized.workoutSessions + 1) * 18,
    );
    const workoutVolumeScore = clamp(
      Math.log10(normalized.workoutSets + normalized.workoutReps + normalized.workoutVolume + 1) * 18,
    );
    const bookProgressScore = normalized.bookTotalPages > 0 ? normalized.bookCompletionRate : readingScore;
    const bookLibraryScore = clamp(normalized.totalBooks * 6 + normalized.bookPagesRead / 120);

    const overallGroups = [
      {
        id: "tasks",
        label: "Tasks",
        value: formatNumber(normalized.lifetimeTasks),
        summary: `${formatNumber(normalized.lifetimeTasksCompleted)} completed lifetime`,
        score: lifetimeTaskCompletion,
        color: "#34d399",
        Icon: ListChecks,
        stats: [
          {
            label: "Completed",
            value: formatNumber(normalized.lifetimeTasksCompleted),
            detail: "Completed tasks across the full task history.",
            inputs: ["taskStats.completed"],
          },
          {
            label: "Open",
            value: formatNumber(normalized.lifetimeTasksTodo + normalized.lifetimeTasksInProgress),
            detail: "Tasks currently marked todo or in progress.",
            inputs: ["taskStats.todo", "taskStats.inProgress"],
          },
          {
            label: "High priority",
            value: formatNumber(normalized.lifetimeHighPriorityTasks),
            detail: "Tasks marked high or urgent priority.",
            inputs: ["taskStats.highPriority"],
          },
          {
            label: "Subtasks",
            value: `${formatNumber(normalized.completedSubtasks)} / ${formatNumber(normalized.totalSubtasks)}`,
            detail: "Completed subtasks compared with total subtasks.",
            inputs: ["taskStats.completedSubtasks", "taskStats.totalSubtasks"],
          },
        ],
        detail: "Lifetime task totals from the dashboard stats API.",
        calculation:
          "Counts Task documents owned by the user and groups them by status, priority, and subtask completion.",
        inputs: ["taskStats"],
      },
      {
        id: "music",
        label: "Music",
        value: formatNumber(normalized.musicTotalTracks),
        summary: normalized.musicConnected
          ? `${formatNumber(normalized.musicTotalHours)} hours logged`
          : "Spotify not connected",
        color: "#22c55e",
        Icon: Music,
        stats: [
          { label: "This week", value: formatNumber(normalized.musicWeekTracks) },
          { label: "This month", value: formatNumber(normalized.musicMonthTracks) },
          { label: "This year", value: formatNumber(normalized.musicYearTracks) },
          { label: "Week minutes", value: formatNumber(normalized.musicWeekMinutes) },
        ],
        topLabel: "Top artists",
        topItems: musicTopArtists.map((artist) => ({
          label: artist.name || "Unknown Artist",
          subLabel: `${formatNumber(artist.minutes)} min`,
          value: `${formatNumber(artist.plays)} plays`,
        })),
        detail: "Synced Spotify listening totals stored in this app.",
        calculation: "Counts SpotifyLog records and sums track duration.",
        inputs: ["musicStats"],
      },
      {
        id: "volumes",
        label: "Volumes",
        value: formatNumber(normalized.volumesPublished),
        summary: `${formatNumber(normalized.totalVolumes)} total, ${formatNumber(normalized.draftVolumes)} drafts`,
        color: "#a78bfa",
        Icon: FileText,
        stats: [
          { label: "Lines published", value: formatNumber(normalized.publishedVolumeLines) },
          { label: "Blessings published", value: formatNumber(normalized.publishedVolumeBlessings) },
          { label: "Favorites", value: formatNumber(normalized.volumeFavorites) },
          {
            label: "Avg rating",
            value: normalized.volumeRatings > 0 ? normalized.volumeAverageRating.toFixed(1) : "No ratings",
          },
        ],
        detail: "Published volume output and engagement from Volume records.",
        calculation:
          "Counts published Volume records and sums published body lines, blessings, favorites, and ratings.",
        inputs: ["volumeStats"],
      },
      {
        id: "workouts",
        label: "Workouts",
        value: formatNumber(normalized.workoutSessions),
        summary: `${formatNumber(normalized.workoutDurationHours)} hours logged`,
        color: "#38bdf8",
        Icon: Dumbbell,
        stats: [
          { label: "This week", value: formatNumber(normalized.workoutsThisWeek) },
          { label: "Exercises", value: formatNumber(normalized.workoutExercises) },
          { label: "Sets", value: formatNumber(normalized.workoutSets) },
          { label: "Reps", value: formatNumber(normalized.workoutReps) },
        ],
        topLabel: "Session feelings",
        topItems: workoutFeelings.map((feeling) => ({
          label: feeling.label || "Unspecified",
          value: `${formatNumber(feeling.count)} logs`,
        })),
        detail: "Workout totals from logged workout sessions.",
        calculation: "Aggregates WorkoutLog sessions, duration, exercises, sets, reps, and session feelings.",
        inputs: ["workoutStats"],
      },
      {
        id: "books",
        label: "Books",
        value: formatNumber(normalized.totalBooks),
        summary: `${formatNumber(normalized.booksFinished)} finished, ${formatNumber(normalized.activeBooks)} active`,
        color: "#c084fc",
        Icon: BookOpen,
        stats: [
          { label: "Pages read", value: formatNumber(normalized.bookPagesRead) },
          { label: "Pages left", value: formatNumber(normalized.bookPagesLeft) },
          { label: "Progress", value: formatPercent(normalized.bookCompletionRate) },
          {
            label: "Avg rating",
            value: normalized.bookRatings > 0 ? normalized.bookAverageRating.toFixed(1) : "No ratings",
          },
        ],
        detail: "Reading and library totals from tracked Book records.",
        calculation: "Aggregates book count, finished status, pages read, total pages, ratings, notes, and PDFs.",
        inputs: ["bookStats"],
      },
    ];

    const rankedLists = [
      {
        label: "Top artists",
        summary: "By synced plays",
        color: "#22c55e",
        Icon: Music,
        items: musicTopArtists.map((artist) => ({
          label: artist.name || "Unknown Artist",
          subLabel: `${formatNumber(artist.minutes)} minutes`,
          value: `${formatNumber(artist.plays)} plays`,
        })),
      },
      {
        label: "Top albums",
        summary: "By synced plays",
        color: "#14b8a6",
        Icon: Music,
        items: musicTopAlbums.map((album) => ({
          label: album.name || "Unknown Album",
          subLabel: `${formatNumber(album.minutes)} minutes`,
          value: `${formatNumber(album.plays)} plays`,
        })),
      },
      {
        label: "Top tracks",
        summary: "By synced plays",
        color: "#84cc16",
        Icon: Music,
        items: musicTopTracks.map((track) => ({
          label: track.name || "Unknown Track",
          subLabel: track.artist || "Unknown Artist",
          value: `${formatNumber(track.plays)} plays`,
        })),
      },
    ];

    const items = [
      {
        id: "lifetimeTaskCompletion",
        label: "Lifetime task completion",
        value: normalized.lifetimeTasks > 0 ? formatPercent(lifetimeTaskCompletion) : "No tasks",
        score: lifetimeTaskCompletion,
        color: "#34d399",
        Icon: ListChecks,
        inputs: ["taskStats.total", "taskStats.completed"],
        summary: `${formatNumber(normalized.lifetimeTasksCompleted)} of ${formatNumber(normalized.lifetimeTasks)} tasks completed`,
        detail:
          "Shows completed tasks across the full task history returned by the dashboard stats endpoint. This is a lifetime metric, separate from today's task completion.",
        calculation: "Lifetime completed tasks divided by lifetime total tasks.",
      },
      {
        id: "taskCompletion",
        label: "Task completion today",
        value: totalTasks > 0 ? formatPercent(taskCompletion) : "No tasks",
        score: taskCompletion,
        color: "#34d399",
        Icon: CheckCircle2,
        inputs: ["tasksCompletedToday", "tasksPending"],
        summary: `${formatNumber(normalized.tasksCompletedToday)} done, ${formatNumber(normalized.tasksPending)} pending`,
        detail:
          "Shows how much of today's visible task workload has been completed. Pending tasks are included so the percentage reflects the current queue, not just completed work.",
        calculation: "Completed tasks divided by completed plus pending tasks.",
      },
      {
        id: "backlogShare",
        label: "Pending task share",
        value: totalTasks > 0 ? formatPercent(backlogShare) : "No tasks",
        score: backlogShare,
        reverseStatus: true,
        overallContribution: totalTasks > 0 ? 100 - backlogShare : 0,
        color: "#fb7185",
        Icon: ListChecks,
        inputs: ["tasksPending", "tasksCompletedToday"],
        summary: `${formatNumber(normalized.tasksPending)} open tasks`,
        detail:
          "Shows how much of the current task queue is still open. Lower is better because it means completed work is taking up more of the queue.",
        calculation: "Pending tasks divided by completed plus pending tasks.",
      },
      {
        id: "musicListeningScore",
        label: "Music listening",
        value: `${formatNumber(normalized.musicTotalTracks)} tracks`,
        score: musicListeningScore,
        color: "#22c55e",
        Icon: Music,
        inputs: ["musicStats.totalTracks", "musicStats.weekTracks", "musicStats.totalHours"],
        summary: `${formatNumber(normalized.musicTotalHours)} hours logged`,
        detail:
          "Summarizes locally logged Spotify plays. It uses saved SpotifyLog records only, so it reflects what has been synced into this app rather than a live Spotify account total.",
        calculation: "Log-scaled total tracks plus a small recent-listening adjustment from this week's plays.",
      },
      {
        id: "volumesPublishedAmount",
        label: "Volumes published",
        value: formatNumber(normalized.volumesPublished),
        score: publishingScore,
        color: "#a78bfa",
        Icon: FileText,
        inputs: ["volumeStats.published"],
        summary: `${formatNumber(normalized.totalVolumes)} total volume records`,
        detail:
          "Shows the number of published volumes directly. Drafts and archived volumes are shown in the overall totals for context, but this metric focuses on shipped output.",
        calculation: "Published volume count returned by the dashboard stats endpoint.",
      },
      {
        id: "publishedVolumeLines",
        label: "Lines published",
        value: formatNumber(normalized.publishedVolumeLines),
        score: clamp(Math.log10(normalized.publishedVolumeLines + 1) * 22),
        color: "#818cf8",
        Icon: FileText,
        inputs: ["volumeStats.publishedBodyLines"],
        summary: `${formatNumber(normalized.publishedVolumeBlessings)} published blessings`,
        detail:
          "Counts body lines from volumes whose status is published. This keeps draft writing separate from published output.",
        calculation: "Sum of bodyLines length for published volumes only.",
      },
      {
        id: "publishedVolumeBlessings",
        label: "Blessings published",
        value: formatNumber(normalized.publishedVolumeBlessings),
        score: clamp(Math.log10(normalized.publishedVolumeBlessings + 1) * 28),
        color: "#f0abfc",
        Icon: Award,
        inputs: ["volumeStats.publishedBlessings"],
        summary: `${formatNumber(normalized.volumeBlessings)} total blessings across all statuses`,
        detail:
          "Counts blessing entries from published volumes only, with total blessings kept available in the source data for comparison.",
        calculation: "Sum of blessings length for published volumes only.",
      },
      {
        id: "volumeEngagementScore",
        label: "Volume engagement",
        value: `${formatNumber(normalized.volumeFavorites)} favorites`,
        score: volumeEngagementScore,
        color: "#f59e0b",
        Icon: Award,
        inputs: ["volumeStats.favorites", "volumeStats.ratings", "volumeStats.averageRating"],
        summary: `${formatNumber(normalized.volumeRatings)} ratings, ${normalized.volumeAverageRating.toFixed(1)} average`,
        detail:
          "Combines favorites, rating count, and average rating into a simple engagement indicator. The raw counts remain visible so the score is not the only thing to interpret.",
        calculation:
          "Favorites multiplied by 4, ratings multiplied by 6, plus average rating multiplied by 12; capped at 100.",
      },
      {
        id: "workoutVolume",
        label: "Workout volume",
        value: formatNumber(normalized.workoutVolume),
        score: workoutVolumeScore,
        color: "#38bdf8",
        Icon: Dumbbell,
        inputs: ["workoutStats.sets", "workoutStats.reps", "workoutStats.volume"],
        summary: `${formatNumber(normalized.workoutSets)} sets, ${formatNumber(normalized.workoutReps)} reps`,
        detail:
          "Summarizes logged strength-training work using the set data stored on workout logs. Volume is reps multiplied by weight where weight exists.",
        calculation: "Log-scaled total of sets, reps, and weighted volume.",
      },
      {
        id: "workoutDuration",
        label: "Workout duration",
        value: `${formatNumber(normalized.workoutDurationHours)} hrs`,
        score: workoutConsistencyScore,
        color: "#0ea5e9",
        Icon: Dumbbell,
        inputs: ["workoutStats.durationMinutes", "workoutStats.sessions", "workoutStats.thisWeek"],
        summary: `${formatNumber(normalized.workoutAverageDuration)} min average session`,
        detail:
          "Shows total logged workout time and average session duration. This depends on sessions with duration values filled in.",
        calculation:
          "Total session minutes converted to hours; score blends weekly sessions and lifetime session count.",
      },
      {
        id: "bookPages",
        label: "Reading pages",
        value: formatNumber(normalized.bookPagesRead),
        score: bookProgressScore,
        color: "#c084fc",
        Icon: BookOpen,
        inputs: ["bookStats.pagesRead", "bookStats.totalPages"],
        summary: `${formatNumber(normalized.bookPagesLeft)} pages left`,
        detail:
          "Tracks pages read across the user's book records. Completion uses pages read divided by total pages, so partial reading progress is visible even before books are finished.",
        calculation: "Pages read divided by total pages across all books.",
      },
      {
        id: "bookLibrary",
        label: "Book library",
        value: formatNumber(normalized.totalBooks),
        score: bookLibraryScore,
        color: "#d8b4fe",
        Icon: BookOpen,
        inputs: ["bookStats.total", "bookStats.finished", "bookStats.active", "bookStats.averageRating"],
        summary: `${formatNumber(normalized.booksFinished)} finished, ${formatNumber(normalized.activeBooks)} active`,
        detail:
          "Shows the size and status of the user's tracked book library, including active books and ratings when available.",
        calculation: "Scaled from total books and pages read; the raw library counts are the primary values.",
      },
      {
        id: "streakProgress",
        label: "Current streak vs best",
        value: `${formatNumber(normalized.currentStreak)} / ${formatNumber(normalized.longestStreak)} days`,
        score: streakProgress,
        overallContribution: streakActivityScore,
        color: "#f59e0b",
        Icon: Flame,
        inputs: ["currentStreak", "longestStreak"],
        summary: `${formatPercent(streakProgress)} of longest streak`,
        detail:
          "Compares the active login streak with the longest login streak saved for the user. This avoids overstating streak strength when the active streak is small relative to the record.",
        calculation: "Current login streak divided by longest login streak.",
      },
      {
        id: "weeklyWorkoutShare",
        label: "Workouts this week",
        value: formatNumber(normalized.workoutsThisWeek),
        score: weeklyWorkoutShare,
        color: "#38bdf8",
        Icon: Dumbbell,
        inputs: ["workoutsThisWeek", "totalWorkouts"],
        summary: `${formatNumber(normalized.totalWorkouts)} lifetime workouts`,
        detail:
          "Shows recent workout activity while still keeping lifetime workouts visible. The score is scaled conservatively against a seven-day week or the lifetime total, whichever is larger.",
        calculation: "Workouts in the last seven days divided by max(lifetime workouts, 7).",
      },
      {
        id: "readingScore",
        label: "Books finished",
        value: formatNumber(normalized.booksFinished),
        score: readingScore,
        color: "#c084fc",
        Icon: BookOpen,
        inputs: ["booksFinished"],
        summary: "Lifetime finished books",
        detail:
          "Displays finished books from the dashboard stats endpoint. The progress score is a simple scaled indicator for this widget, not a reading goal completion percentage.",
        calculation: "Finished books multiplied by 8, capped at 100.",
      },
      {
        id: "collectionDiversity",
        label: "Collection diversity",
        value: `${formatNumber(normalized.collectionTypes)} types`,
        score: collectionDiversity,
        color: "#f472b6",
        Icon: Package,
        inputs: ["recentAcquisitions"],
        summary: `${formatNumber(normalized.collectibles)} total collectibles`,
        detail:
          "Uses recent acquisition types to show whether collection activity is spread across categories. Total collectibles are shown separately so volume and variety are not confused.",
        calculation: "Recent acquisition type count divided by four supported collection categories.",
      },
      {
        id: "goalProgressAverage",
        label: "Average goal progress",
        value: formatPercent(normalized.goalProgressAverage),
        score: normalized.goalProgressAverage,
        color: "#84cc16",
        Icon: Goal,
        inputs: ["allGoals", "goals"],
        summary: `${formatNumber(normalized.completedGoals)} completed goals`,
        detail:
          "Averages structured yearly goal progress when available, then falls back to dashboard goal percentages. Each goal is capped at 100% so over-complete goals do not distort the average.",
        calculation: "Average of current divided by target across yearly goals, capped per goal.",
      },
      {
        id: "budgetScore",
        label: "Budget total",
        value: currencyFormatter.format(normalized.totalBudget),
        score: budgetScore,
        color: "#2dd4bf",
        Icon: WalletCards,
        inputs: ["totalBudget"],
        summary: "Total budget amount",
        detail:
          "Shows the total budget amount returned by the dashboard stats endpoint. The score uses a logarithmic scale so larger dollar values remain readable beside non-financial stats.",
        calculation: "log10(total budget + 1) multiplied by 18, capped at 100.",
      },
    ];

    const overallScore = calculateOverallActivityScore(items);

    return {
      normalized,
      derived: {
        taskCompletion,
        backlogShare,
        streakProgress,
        weeklyWorkoutShare,
        collectionDiversity,
        readingScore,
        publishingScore,
        budgetScore,
        lifetimeTaskCompletion,
        subtaskCompletion,
        musicRecentShare,
        musicListeningScore,
        volumePublishRate,
        volumeEngagementScore,
        overallScore,
      },
      acquisitionTypes,
      overallGroups,
      rankedLists,
      items,
      overallScore,
    };
  }, [stats]);

  const selectedItem = model.items.find((item) => item.id === selectedMetricId) || model.items[0];

  const selectFromBreakdown = (metricId) => {
    setSelectedMetricId(metricId);
    setActiveView("overview");
  };

  const selectView = (view) => {
    setActiveView(view);
  };

  const openStatPopover = (event, info) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 360;
    const height = 320;
    const padding = 16;
    const viewportWidth = typeof window === "undefined" ? width + padding * 2 : window.innerWidth;
    const viewportHeight = typeof window === "undefined" ? height + padding * 2 : window.innerHeight - 57; // 57px bottom nav
    const x = clamp(rect.left + rect.width / 2, padding + width / 2, viewportWidth - padding - width / 2);
    const below = rect.bottom + 10;
    const y = below + height > viewportHeight - padding ? Math.max(padding, rect.top - height - 10) : below;

    setStatPopover({ ...info, x, y });
  };

  return (
    <div>
      <section className="space-y-4">
        <div className="pf-panel overflow-hidden">
          <div className="flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:text-left">
            <ScoreRing value={model.overallScore} />
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-semibold tracking-[-0.02em] text-text-main">Activity score</h3>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-text-secondary">
                A blend of tasks, music, volumes, streaks, workouts, reading, collections, goals and budget.
              </p>
              <p className="mt-3 text-sm font-medium" style={{ color: getStatus(model.overallScore).color }}>
                {getStatus(model.overallScore).label}
              </p>
            </div>
          </div>
          <div className="pf-ledger border-t border-white/[0.06]" style={{ "--pf-cols": 4 }}>
            {[
              ["Lifetime tasks", model.normalized.lifetimeTasks],
              ["Music tracks", model.normalized.musicTotalTracks],
              ["Volumes", model.normalized.totalVolumes],
              ["Collectibles", model.normalized.collectibles],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="truncate text-xl font-semibold tabular-nums tracking-[-0.02em] text-text-main">
                  {formatNumber(value)}
                </p>
                <p className="mt-0.5 truncate text-xs text-text-secondary">{label}</p>
              </div>
            ))}
          </div>
        </div>

          <OverallSection groups={model.overallGroups} onInfo={openStatPopover} />

          <div className="space-y-3">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-text-main">Listening</h3>
              <p className={`mt-0.5 text-sm ${aeroMuted}`}>Ranked from your synced Spotify history.</p>
            </div>
            <RankedListsSection lists={model.rankedLists} onInfo={openStatPopover} />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-text-main">Metrics</h3>
              <p className={`mt-0.5 text-sm ${aeroMuted}`}>Each score runs from 0 to 100.</p>
            </div>
            <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
              <div className="pf-tabs w-max" role="tablist" aria-label="Metric views">
                <ViewButton active={activeView === "overview"} icon={BarChart3} onClick={() => selectView("overview")} title="Overview">
                  Overview
                </ViewButton>
                <ViewButton active={activeView === "breakdown"} icon={ListChecks} onClick={() => selectView("breakdown")} title="Breakdown">
                  Breakdown
                </ViewButton>
                <ViewButton active={activeView === "data"} icon={Database} onClick={() => selectView("data")} title="Data">
                  Data
                </ViewButton>
              </div>
            </div>
          </div>

          {activeView === "overview" && (
            <>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {model.items.map((item) => (
                  <SummaryCard
                    key={item.id}
                    item={item}
                    active={item.id === selectedItem.id}
                    onClick={() => setSelectedMetricId(item.id)}
                  />
                ))}
              </div>
              <DetailPanel item={selectedItem} />
            </>
          )}

          {activeView === "breakdown" && (
            <div className="grid gap-3">
              {model.items.map((item) => (
                <BreakdownRow key={item.id} item={item} onSelect={() => selectFromBreakdown(item.id)} />
              ))}
            </div>
          )}

          {activeView === "data" && (
            <DataSourceView
              normalized={model.normalized}
              derived={model.derived}
              acquisitionTypes={model.acquisitionTypes}
              onInfo={openStatPopover}
            />
          )}
      </section>
      <StatInfoPopover info={statPopover} onClose={() => setStatPopover(null)} popoverRef={statPopoverRef} />
    </div>
  );
};

export default UserStatsWidget;
