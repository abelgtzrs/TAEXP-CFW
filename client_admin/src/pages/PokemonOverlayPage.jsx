import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import KantoBadge from "../components/pokemonOverlay/KantoBadge";
import TeamSlot from "../components/pokemonOverlay/TeamSlot";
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

  const slots = Array.from({ length: 6 }, (_, i) => run.team[i]);
  const panel = "bg-[#0c0a05] border-[#ffbf00]";

  return (
    <div
      className="fixed left-0 top-0 grid h-[1080px] w-[1920px] grid-cols-[480px_1440px] grid-rows-[56px_960px_64px] overflow-hidden text-[#ffbf00]"
      style={{ fontFamily: "VT323, monospace" }}
    >
      <header className={`${panel} col-span-2 grid grid-cols-[1fr_auto_1fr] items-center border-b-2 px-5 text-[32px] leading-none`}>
        <h1 className="truncate">{run.title}</h1>
        <div className="flex gap-3">
          {run.badges.map((badge) => (
            <KantoBadge key={badge.name} {...badge} />
          ))}
        </div>
        <div className="flex justify-end gap-6">
          <span className="text-[#c99a1a]">{run.game}</span>
          <span className="tabular-nums">{formatPlayTime(run.playTime)}</span>
        </div>
      </header>

      <ul className={`${panel} shadow-[inset_-2px_0_0_#ffbf00]`}>
        {slots.map((mon, i) => (
          <TeamSlot key={mon?.pid ?? `empty-${i}`} mon={mon} />
        ))}
      </ul>
      <div />

      <footer className={`${panel} col-span-2 grid grid-cols-[478px_1fr] items-center border-t-2`}>
        <div className="truncate border-r-2 border-[#ffbf00] px-5 text-[34px] leading-[62px]">{run.area || "Waiting for the game"}</div>
        <ul className="flex min-w-0 text-[26px] leading-none">
          {run.events.map((event, i) => (
            <li
              key={event._id}
              className={`route-enter flex min-w-0 items-center gap-2 px-5 ${i === 0 ? "flex-none text-white" : "text-[#c99a1a]"}`}
            >
              {event.sprite && <img src={getAssetUrl(event.sprite)} alt="" className="h-11 w-11 flex-none object-contain" />}
              <span className="truncate">{event.message}</span>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
