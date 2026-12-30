import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw, Trash2 } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import StyledInput from "../components/ui/StyledInput";
import Widget from "../components/ui/Widget";
import { getAssetUrl } from "../services/api";
import {
  createRun,
  deleteRun,
  listRunEvents,
  listRuns,
  overlayUrl,
  setRunCompleted,
  trackerCommand,
} from "../services/pokemonRunService";
import { GENDER_SYMBOLS, formatPlayTime } from "../utils/pokemonRuns";

const EVENT_LABELS = {
  caught: "Catches",
  obtained: "Gifts and trades",
  hatched: "Hatches",
  evolved: "Evolutions",
  level_up: "Level-ups",
  move_learned: "New moves",
  team_change: "Team changes",
  fainted: "Faints",
  whiteout: "Whiteouts",
  badge: "Badges",
  area: "New areas",
  champion: "Hall of Fame",
};
const button =
  "inline-flex items-center gap-2 rounded-md border border-white/10 px-3 py-2 text-sm text-text-main hover:border-white/30 disabled:opacity-50";
const errorText = (err, fallback) => err.response?.data?.message || fallback;

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div>
      <div className="mb-1 text-sm text-text-secondary">{label}</div>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md bg-background px-3 py-2 text-sm text-text-main">{value}</code>
        <button type="button" className={button} onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function RunLog({ run }) {
  const [type, setType] = useState("");
  const [log, setLog] = useState(null); // { events, hasMore, totals }
  const [error, setError] = useState("");

  // run changes on every refresh, which reloads the log too
  useEffect(() => {
    let stale = false;
    listRunEvents(run._id, { type: type || undefined })
      .then((data) => {
        if (stale) return;
        setLog(data);
        setError("");
      })
      .catch((err) => !stale && setError(errorText(err, "Could not load the log.")));
    return () => {
      stale = true;
    };
  }, [run, type]);

  const loadOlder = async () => {
    try {
      const older = await listRunEvents(run._id, { type: type || undefined, before: log.events.at(-1)._id });
      setLog({ ...older, events: [...log.events, ...older.events] });
    } catch (err) {
      setError(errorText(err, "Could not load older events."));
    }
  };

  const totals = log?.totals || {};
  return (
    <Widget
      title="Run log"
      titleChildren={
        <select
          aria-label="Filter events"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-md border border-white/10 bg-background px-2 py-1 text-sm text-text-main"
        >
          <option value="">All events</option>
          {Object.entries(EVENT_LABELS)
            .filter(([key]) => totals[key])
            .map(([key, label]) => (
              <option key={key} value={key}>
                {label} ({totals[key]})
              </option>
            ))}
        </select>
      }
    >
      {error && <p className="mb-3 text-sm text-status-danger">{error}</p>}
      {log?.events.length === 0 && (
        <p className="text-sm text-text-secondary">Nothing logged yet. Events appear here once the tracker is connected.</p>
      )}
      <ol className="divide-y divide-white/[0.06]">
        {log?.events.map((event) => (
          <li key={event._id} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-16 flex-none tabular-nums text-text-secondary">{formatPlayTime(event.playTime)}</span>
            <span className="flex h-8 w-8 flex-none items-center justify-center">
              {event.sprite && <img src={getAssetUrl(event.sprite)} alt="" loading="lazy" className="max-h-8 max-w-8" />}
            </span>
            <span className="min-w-0 flex-1 text-text-main">{event.message}</span>
            <time className="hidden flex-none text-text-secondary sm:block" dateTime={event.createdAt}>
              {new Date(event.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
            </time>
          </li>
        ))}
      </ol>
      {log?.hasMore && (
        <button type="button" className={`${button} mt-4`} onClick={loadOlder}>
          Load older events
        </button>
      )}
    </Widget>
  );
}

function RunDetails({ run, onToggleCompleted, onDelete }) {
  const facts = [
    ["Game", run.game || "Not connected yet"],
    ["Playtime", formatPlayTime(run.playTime)],
    ["Badges", `${run.badges.filter((badge) => badge.earned).length}/8`],
    ["Location", run.area || "Unknown"],
    ["Last update", run.liveAt ? new Date(run.liveAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Never"],
  ];

  return (
    <div className="min-w-0 space-y-4">
      <Widget
        title={run.title}
        titleChildren={
          <div className="flex gap-2">
            <button type="button" className={button} onClick={onToggleCompleted}>
              {run.completedAt ? "Resume run" : "Mark completed"}
            </button>
            <button type="button" className={button} onClick={onDelete} aria-label={`Delete ${run.title}`}>
              <Trash2 size={16} />
            </button>
          </div>
        }
      >
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-text-secondary">{label}</dt>
              <dd className="text-sm text-text-main">{value}</dd>
            </div>
          ))}
        </dl>
        {run.team.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-3">
            {run.team.map((mon) => (
              <li key={mon.pid} className="flex min-w-0 items-center gap-3 text-sm">
                <span className="flex h-12 w-12 flex-none items-center justify-center">
                  {mon.sprite && <img src={getAssetUrl(mon.sprite)} alt="" className="max-h-12 max-w-12" />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-text-main">
                    {mon.name} {GENDER_SYMBOLS[mon.gender]}
                  </span>
                  {!mon.isEgg && (
                    <span className="text-text-secondary">
                      Lv. {mon.level}, {mon.nature}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      {!run.completedAt && (
        // Closed once connected so the tracker key isn't on screen while streaming.
        <details open={!run.liveAt} className="rounded-xl border border-white/[0.08] bg-surface px-4 py-3">
          <summary className="cursor-pointer text-sm text-text-main">Stream setup</summary>
          <div className="mt-4 space-y-4">
            <CopyField label="OBS browser source (1920 x 1080)" value={overlayUrl(run)} />
            <CopyField label="Tracker command, run in tools/pokemon-tracker. Keep it private." value={trackerCommand(run)} />
            <p className="text-sm text-text-secondary">
              Load the game in BizHawk and open tracker.lua in its Lua Console, then run the command. Full steps are in
              tools/pokemon-tracker/README.md.
            </p>
          </div>
        </details>
      )}

      <RunLog run={run} />
    </div>
  );
}

export default function PokemonRunsPage() {
  const [runs, setRuns] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  // Runs an action and reloads the list; errors show at the top of the page.
  const perform = useCallback(async (action, fallback) => {
    try {
      await action();
      setRuns(await listRuns());
      setError("");
    } catch (err) {
      setError(errorText(err, fallback));
    }
  }, []);

  const refresh = useCallback(() => perform(async () => {}, "Could not load your runs."), [perform]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = runs?.find((run) => run._id === selectedId) || runs?.[0];

  const submit = (e) => {
    e.preventDefault();
    perform(async () => {
      const created = await createRun(title);
      setSelectedId(created._id);
      setTitle("");
    }, "Could not create the run.");
  };

  const remove = () => {
    if (!window.confirm(`Delete ${selected.title} and its whole log? This can't be undone.`)) return;
    perform(() => deleteRun(selected._id), "Could not delete the run.");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pokémon Runs"
        subtitle="Stream overlay links and the history of each playthrough."
        actions={
          <button type="button" className={button} onClick={refresh}>
            <RefreshCw size={16} /> Refresh
          </button>
        }
      />
      {error && <p className="px-3 text-sm text-status-danger">{error}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-4">
          <form onSubmit={submit} className="flex gap-2">
            <StyledInput
              aria-label="New run name"
              placeholder="New run name"
              value={title}
              maxLength={60}
              required
              onChange={(e) => setTitle(e.target.value)}
            />
            <button type="submit" className={button}>
              Create
            </button>
          </form>
          <ul className="space-y-2">
            {runs?.map((run) => (
              <li key={run._id}>
                <button
                  type="button"
                  aria-pressed={run === selected}
                  onClick={() => setSelectedId(run._id)}
                  className={`w-full rounded-md border px-3 py-2 text-left ${
                    run === selected ? "border-primary bg-surface" : "border-white/[0.08] hover:border-white/20"
                  }`}
                >
                  <span className="block truncate text-sm text-text-main">{run.title}</span>
                  <span className="text-sm text-text-secondary">
                    {run.completedAt ? "Completed" : run.game || "Not connected yet"}, {formatPlayTime(run.playTime)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {selected && (
          <RunDetails
            key={selected._id}
            run={selected}
            onToggleCompleted={() =>
              perform(() => setRunCompleted(selected._id, !selected.completedAt), "Could not update the run.")
            }
            onDelete={remove}
          />
        )}
        {runs?.length === 0 && (
          <p className="text-sm text-text-secondary">Name your first run to get its overlay link and tracker command.</p>
        )}
      </div>
    </div>
  );
}
