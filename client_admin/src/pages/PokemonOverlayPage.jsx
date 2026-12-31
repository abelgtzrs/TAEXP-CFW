import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "@fontsource/barlow-condensed/600.css";
import KantoBadge from "../components/pokemonOverlay/KantoBadge";
import TeamSlot, { LeadSlot } from "../components/pokemonOverlay/TeamSlot";
import { getAssetUrl } from "../services/api";
import { getOverlay } from "../services/pokemonRunService";
import { formatPlayTime } from "../utils/pokemonRuns";

const POLL_MS = 1000;

// 1920x1080 OBS browser source. The see-through game window is 1440x960 at (480, 56): exactly 6x GBA.
export default function PokemonOverlayPage() {
  const { overlayKey } = useParams();
  const [run, setRun] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let timer;
    let stopped = false;
    const poll = async () => {
      try {
        const next = await getOverlay(overlayKey);
        if (stopped) return;
        setRun(next);
      } catch (error) {
        // On connection trouble, keep showing the last update.
        if (!stopped && error.response?.status === 404) setNotFound(true);
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [overlayKey]);

  // The app paints its theme color on the page; OBS needs it clear.
  useEffect(() => {
    const elements = [document.documentElement, document.body];
    elements.forEach((el) => el.style.setProperty("background", "transparent", "important"));
    return () => elements.forEach((el) => el.style.removeProperty("background"));
  }, []);

  if (notFound) return <p className="bg-black p-6 text-white">This overlay link isn&apos;t valid. Copy it again from the Runs page.</p>;
  if (!run) return null;

  const [lead, ...bench] = Array.from({ length: 6 }, (_, i) => run.team[i]);
  const { counters } = run;
  const number = (value) => value.toLocaleString("en-US");
  const facts = [
    ...(counters
      ? [
          ["Caught", number(counters.dexCaught)],
          ["Seen", number(counters.dexSeen)],
          ["Battles", number(counters.battles)],
          ["Faints", number(counters.faints)],
          ["Steps", number(counters.steps)],
          ["Money", `₽${number(counters.money)}`],
        ]
      : []),
    ["Time", formatPlayTime(run.playTime)],
  ];

  return (
    <div
      className="fixed left-0 top-0 grid h-[1080px] w-[1920px] grid-cols-[480px_1440px] grid-rows-[56px_960px_64px] overflow-hidden font-semibold tabular-nums text-[#f3f1ec]"
      style={{ fontFamily: "'Barlow Condensed', sans-serif" }}
    >
      <header className="col-span-2 grid grid-cols-[464px_auto_1fr] items-center bg-[#121314] px-4 text-[28px] leading-none">
        <h1 className="flex min-w-0 items-baseline gap-3 pr-4 text-[32px]">
          <span className="truncate">{run.title}</span>
          <span className="flex-none text-[24px] text-[#a5a49e]">{run.game}</span>
        </h1>
        <div className="flex gap-2 pl-4">
          {run.badges.map((badge) => (
            <KantoBadge key={badge.name} {...badge} />
          ))}
        </div>
        <dl className="flex justify-end gap-6">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline gap-2">
              <dt className="text-[22px] text-[#a5a49e]">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <ul className="grid grid-rows-[320px_repeat(5,128px)]">
        <LeadSlot key={lead?.pid} mon={lead} />
        {bench.map((mon, i) => (
          <TeamSlot key={mon?.pid ?? `empty-${i}`} mon={mon} />
        ))}
      </ul>
      <div />

      <footer className="col-span-2 grid grid-cols-[480px_1fr] items-center bg-[#121314]">
        <div className="truncate bg-[#ffbf00] px-4 text-[36px] leading-[64px] text-[#121314]">{run.area || "Waiting for the game"}</div>
        <ul className="flex min-w-0 text-[28px] leading-none">
          {run.events.map((event, i) => (
            <li
              key={event._id}
              className={`route-enter flex min-w-0 items-center gap-3 px-5 ${i === 0 ? "flex-none text-[32px]" : "text-[#a5a49e]"}`}
            >
              {event.sprite && <img src={getAssetUrl(event.sprite)} alt="" className="h-11 w-11 flex-none object-contain" />}
              <span className="truncate leading-[1.2]">{event.message}</span>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
