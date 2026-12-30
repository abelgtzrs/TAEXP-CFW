import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AudioLines } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import SpotifyWidget from "../dashboard/SpotifyWidget";

const fetchTrack = async () => {
  const { data } = await api.get("/spotify/currently-playing");
  const current = data?.data;
  const item = current?.item || current?.track;
  if (item?.name) {
    const artist = (item.artists || []).map((a) => a.name).join(", ");
    return {
      name: item.name,
      meta: current.is_playing ? artist : ["Paused", artist].filter(Boolean).join(", "),
      art: item.album?.images?.at(-1)?.url, // smallest size
      isPlaying: Boolean(current.is_playing),
    };
  }
  const recent = await api.get("/spotify/recently-played?limit=1");
  const last = recent.data?.items?.[0];
  if (!last?.trackName) return { name: "Nothing playing", meta: "Spotify" };
  return {
    name: last.trackName,
    meta: ["Last played", last.artistName].filter(Boolean).join(", "),
    art: last.albumArtUrl,
  };
};

// Current or last Spotify track. Links to the stats page; hovering with a mouse opens the full widget.
export default function SidebarNowPlaying({ isCollapsed, onNavigate }) {
  const { user } = useAuth();
  const connected = Boolean(user?.spotifyConnected);
  const [track, setTrack] = useState(null);
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(null);

  useEffect(() => {
    if (!connected) return;
    let cancelled = false;
    const load = async () => {
      let next;
      try {
        next = await fetchTrack();
      } catch {
        next = { name: "Spotify", meta: "Unavailable" };
      }
      if (!cancelled) setTrack(next);
    };
    load();
    const interval = setInterval(load, 20000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [connected]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const { name, meta, art, isPlaying } = connected
    ? track || { name: "Spotify", meta: "Loading…" }
    : { name: "Spotify", meta: "Not connected" };

  return (
    <div
      className={`sidebar-now-playing ${isCollapsed ? "is-rail" : ""}`}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(closeTimer.current);
        setOpen(true);
      }}
      onPointerLeave={() => {
        closeTimer.current = setTimeout(() => setOpen(false), 180);
      }}
    >
      <Link
        to="/spotify-stats"
        onClick={() => {
          setOpen(false);
          onNavigate?.();
        }}
        aria-label={`${isPlaying ? "Now playing: " : ""}${name}, ${meta}. Open Spotify stats`}
        className="sidebar-now-playing-link"
      >
        <span className="sidebar-vinyl" aria-hidden="true">
          <span className="sidebar-vinyl-disc">
            <span className="sidebar-vinyl-label">
              {art && <img key={art} src={art} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />}
            </span>
          </span>
        </span>
        <span className={`sidebar-profile-text ${isCollapsed ? "is-collapsed" : ""}`}>
          <span className="min-w-0 flex-1">
            <span className="sidebar-now-playing-name">{name}</span>
            <span className="sidebar-profile-meta">{meta}</span>
          </span>
          {isPlaying && <AudioLines size={14} className="shrink-0 text-primary" aria-hidden="true" />}
        </span>
      </Link>
      {open && (
        <div role="dialog" aria-label="Spotify" className="sidebar-now-playing-pop pop-enter">
          <SpotifyWidget />
        </div>
      )}
    </div>
  );
}
