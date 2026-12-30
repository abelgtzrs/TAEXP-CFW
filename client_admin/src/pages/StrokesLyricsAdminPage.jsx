import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Pencil, Trash2, X, RefreshCw, Disc3, ArrowUp, ArrowDown, Search, ChevronRight } from "lucide-react";
import {
  createStrokesAlbum,
  createStrokesSong,
  deleteStrokesAlbum,
  deleteStrokesSong,
  listStrokesAlbums,
  listStrokesSongs,
  updateStrokesAlbum,
  updateStrokesSong,
} from "../services/strokesAdminService";
import { formatLyric, getLyricStats, groupSongsByAlbum } from "../utils/strokesLyrics";

const emptySongForm = {
  title: "",
  album: "",
  lyrics: [""],
};

const emptyAlbumForm = {
  name: "",
  year: "",
  coverImageUrl: "",
};

const formatAlbumLabel = (album) => {
  if (!album) return "Unknown album";
  const year = Number.isFinite(Number(album.year)) ? ` (${album.year})` : "";
  return `${album.name || "Untitled"}${year}`;
};

const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;

const LyricStats = ({ stats }) => (
  <p className="dashboard-meta tabular-nums">
    <span>{plural(stats.lines.length, "line")}</span>
    <span>{plural(stats.totalChars, "character")}</span>
    <span>{stats.avgChars} average per line</span>
  </p>
);

const LyricBlock = ({ lyric }) => {
  const stats = getLyricStats(lyric);
  return (
    <li className="py-3">
      {stats.lines.map((line, idx) => (
        <div key={idx} className="flex items-baseline justify-between gap-4 text-sm leading-6">
          <span className="min-w-0 break-words text-text-main">{line.text}</span>
          <span className="shrink-0 text-xs tabular-nums text-text-secondary" title={plural(line.chars, "character")}>
            {line.chars}
            <span className="sr-only"> characters</span>
          </span>
        </div>
      ))}
      <div className="mt-1.5">
        <LyricStats stats={stats} />
      </div>
    </li>
  );
};

const RowActions = ({ name, onEdit, onDelete, deleteBlocked }) => (
  <div className="flex shrink-0 gap-1.5">
    <button type="button" onClick={onEdit} className="dash-btn dash-btn-icon" title="Edit" aria-label={`Edit ${name}`}>
      <Pencil size={13} />
    </button>
    <button
      type="button"
      onClick={onDelete}
      disabled={Boolean(deleteBlocked)}
      className="dash-btn dash-btn-icon dash-btn-danger"
      title={deleteBlocked || "Delete"}
      aria-label={`Delete ${name}`}
    >
      <Trash2 size={13} />
    </button>
  </div>
);

const SongRow = ({ song, search, onEdit, onDelete }) => {
  const lyrics = song.lyrics || [];
  const q = search.toLowerCase().trim();
  // Open the song when the search hit is inside its lyrics, otherwise the match would be hidden.
  const lyricHit = Boolean(q) && lyrics.some((lyric) => formatLyric(lyric).toLowerCase().includes(q));

  return (
    <li className="relative">
      <details open={lyricHit} className="group">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-3 rounded-md py-2 pl-2 pr-20 hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden">
          <ChevronRight
            size={15}
            className="shrink-0 text-text-secondary transition-transform group-open:rotate-90"
            aria-hidden="true"
          />
          <h3 className="min-w-0 break-words text-sm font-medium text-text-main">{song.title}</h3>
          <span className="ml-auto shrink-0 text-xs tabular-nums text-text-secondary">
            {plural(lyrics.length, "lyric")}
          </span>
        </summary>
        {lyrics.length ? (
          <ul className="dash-rows max-w-2xl pb-3 pl-[35px] pr-2">
            {lyrics.map((lyric, idx) => (
              <LyricBlock key={idx} lyric={lyric} />
            ))}
          </ul>
        ) : (
          <p className="pb-4 pl-[35px] text-sm text-text-secondary">No lyrics saved for this song.</p>
        )}
      </details>
      <div className="absolute right-0 top-[10px]">
        <RowActions name={song.title} onEdit={onEdit} onDelete={onDelete} />
      </div>
    </li>
  );
};

export default function StrokesLyricsAdminPage() {
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [songForm, setSongForm] = useState(emptySongForm);
  const [albumForm, setAlbumForm] = useState(emptyAlbumForm);
  const [editingSongId, setEditingSongId] = useState(null);
  const [editingAlbumId, setEditingAlbumId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingSong, setSavingSong] = useState(false);
  const [savingAlbum, setSavingAlbum] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [openForm, setOpenForm] = useState(null); // null | "song" | "album"
  const formRef = useRef(null);

  const albumOptions = useMemo(
    () =>
      [...albums].sort(
        (a, b) =>
          Number(a?.year || 0) - Number(b?.year || 0) || String(a?.name || "").localeCompare(String(b?.name || "")),
      ),
    [albums],
  );

  const groups = useMemo(() => groupSongsByAlbum(albumOptions, songs, search), [albumOptions, songs, search]);

  const totals = useMemo(() => {
    const stats = songs.flatMap((song) => song.lyrics || []).map(getLyricStats);
    return {
      lyrics: stats.length,
      lines: stats.reduce((sum, item) => sum + item.lines.length, 0),
      chars: stats.reduce((sum, item) => sum + item.totalChars, 0),
    };
  }, [songs]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [albumList, songList] = await Promise.all([listStrokesAlbums(), listStrokesSongs()]);
      setAlbums(Array.isArray(albumList) ? albumList : []);
      setSongs(Array.isArray(songList) ? songList : []);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to load Strokes lyrics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // The form sits above the list, so bring it into view when it opens from a row further down.
  useEffect(() => {
    if (openForm) formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [openForm, editingSongId, editingAlbumId]);

  const closeForm = () => {
    setOpenForm(null);
    setEditingSongId(null);
    setEditingAlbumId(null);
  };

  const startNewSong = (albumId) => {
    setEditingSongId(null);
    setError("");
    setSongForm({
      ...emptySongForm,
      album: albumId || albumOptions[0]?._id || "",
    });
    setOpenForm("song");
  };

  const startNewAlbum = () => {
    setEditingAlbumId(null);
    setError("");
    setAlbumForm(emptyAlbumForm);
    setOpenForm("album");
  };

  const updateLyricLine = (idx, value) => {
    setSongForm((prev) => {
      const nextLyrics = [...prev.lyrics];
      nextLyrics[idx] = value;
      return { ...prev, lyrics: nextLyrics };
    });
  };

  const addLyricLine = () => {
    setSongForm((prev) => ({ ...prev, lyrics: [...prev.lyrics, ""] }));
  };

  const removeLyricLine = (idx) => {
    setSongForm((prev) => {
      const nextLyrics = prev.lyrics.filter((_, index) => index !== idx);
      return { ...prev, lyrics: nextLyrics.length ? nextLyrics : [""] };
    });
  };

  const moveLyricLine = (idx, direction) => {
    setSongForm((prev) => {
      const nextIdx = idx + direction;
      if (nextIdx < 0 || nextIdx >= prev.lyrics.length) return prev;
      const nextLyrics = [...prev.lyrics];
      const current = nextLyrics[idx];
      nextLyrics[idx] = nextLyrics[nextIdx];
      nextLyrics[nextIdx] = current;
      return { ...prev, lyrics: nextLyrics };
    });
  };

  const submitSong = async (event) => {
    event.preventDefault();
    setSavingSong(true);
    setError("");

    try {
      const title = songForm.title.trim();
      const album = songForm.album;
      const lyrics = (songForm.lyrics || []).map((line) => String(line || "").trim()).filter(Boolean);

      if (!title) throw new Error("Song title is required.");
      if (!album) throw new Error("Album is required.");

      const payload = { title, album, lyrics };

      if (editingSongId) {
        await updateStrokesSong(editingSongId, payload);
      } else {
        await createStrokesSong(payload);
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to save song lyrics.");
    } finally {
      setSavingSong(false);
    }
  };

  const submitAlbum = async (event) => {
    event.preventDefault();
    setSavingAlbum(true);
    setError("");

    try {
      const name = albumForm.name.trim();
      const year = Number(albumForm.year);
      const coverImageUrl = albumForm.coverImageUrl.trim();

      if (!name) throw new Error("Album name is required.");
      if (!Number.isFinite(year)) throw new Error("Album year is required.");
      if (!coverImageUrl) throw new Error("Album cover URL is required.");

      const payload = { name, year, coverImageUrl };
      if (editingAlbumId) {
        await updateStrokesAlbum(editingAlbumId, payload);
      } else {
        await createStrokesAlbum(payload);
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to save album.");
    } finally {
      setSavingAlbum(false);
    }
  };

  const startEdit = (song) => {
    setEditingSongId(song._id);
    setError("");
    setSongForm({
      title: song?.title || "",
      album: song?.album?._id || "",
      lyrics: (song?.lyrics || []).length ? [...song.lyrics] : [""],
    });
    setOpenForm("song");
  };

  const startAlbumEdit = (album) => {
    setEditingAlbumId(album._id);
    setError("");
    setAlbumForm({
      name: album?.name || "",
      year: String(album?.year || ""),
      coverImageUrl: album?.coverImageUrl || "",
    });
    setOpenForm("album");
  };

  const removeSong = async (song) => {
    if (!window.confirm(`Delete \"${song?.title || "this song"}\"?`)) return;

    try {
      await deleteStrokesSong(song._id);
      if (editingSongId === song._id) closeForm();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to delete song.");
    }
  };

  const removeAlbum = async (album) => {
    if (!window.confirm(`Delete album \"${album?.name || "this album"}\"?`)) return;

    try {
      await deleteStrokesAlbum(album._id);
      if (editingAlbumId === album._id) closeForm();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to delete album.");
    }
  };

  const kpis = [
    { label: "Songs", value: songs.length },
    { label: "Lyrics", value: totals.lyrics },
    { label: "Lines", value: totals.lines },
    { label: "Characters", value: totals.chars },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-text-main sm:text-3xl">Strokes Lyrics</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Select a song to see its lyrics. The number beside each line is its character count.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="dash-btn !min-h-[40px]"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
          <button type="button" onClick={startNewAlbum} className="dash-btn !min-h-[40px]">
            Add album
          </button>
          <button type="button" onClick={() => startNewSong()} className="bk-cta !min-h-[40px] !w-auto gap-1.5 px-4">
            <Plus size={16} />
            Add song
          </button>
        </div>
      </header>

      <div className="dashboard-kpi-panel mt-6 grid grid-cols-2 sm:grid-cols-4">
        {kpis.map(({ label, value }) => (
          <div key={label} className="bg-surface px-4 py-3">
            <p className="text-xs text-text-secondary">{label}</p>
            <p className="dash-value mt-1 text-xl">{loading && !songs.length ? "–" : value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div ref={formRef} className="scroll-mt-4">
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        {openForm === "song" && (
          <form onSubmit={submitSong} className="studio-panel mt-6 space-y-4 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-text-main">{editingSongId ? "Edit song" : "Add song"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="text-xs text-text-secondary">Title</span>
                <input
                  value={songForm.title}
                  onChange={(e) => setSongForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Reptilia"
                  className="bk-field"
                  required
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-text-secondary">Album</span>
                <select
                  value={songForm.album}
                  onChange={(e) => setSongForm((prev) => ({ ...prev, album: e.target.value }))}
                  className="bk-field"
                  required
                >
                  <option value="">Select an album</option>
                  {albumOptions.map((album) => (
                    <option key={album._id} value={album._id}>
                      {formatAlbumLabel(album)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-text-secondary">Lyrics. Press Enter for a new line within a lyric.</p>
              {songForm.lyrics.map((line, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <textarea
                      value={line}
                      onChange={(e) => updateLyricLine(idx, e.target.value)}
                      aria-label={`Lyric ${idx + 1}`}
                      className="bk-field"
                      rows={4}
                    />
                    <LyricStats stats={getLyricStats(line)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => moveLyricLine(idx, -1)}
                      className="dash-btn dash-btn-icon"
                      disabled={idx === 0}
                      title="Move up"
                      aria-label={`Move lyric ${idx + 1} up`}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLyricLine(idx, 1)}
                      className="dash-btn dash-btn-icon"
                      disabled={idx === songForm.lyrics.length - 1}
                      title="Move down"
                      aria-label={`Move lyric ${idx + 1} down`}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLyricLine(idx)}
                      className="dash-btn dash-btn-icon dash-btn-danger"
                      title="Remove lyric"
                      aria-label={`Remove lyric ${idx + 1}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={addLyricLine} className="dash-btn">
                <Plus size={13} />
                Add lyric
              </button>
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={savingSong} className="bk-cta !w-auto px-5">
                {savingSong ? "Saving…" : "Save song"}
              </button>
              <button type="button" onClick={closeForm} className="dash-btn px-4">
                Cancel
              </button>
            </div>
          </form>
        )}

        {openForm === "album" && (
          <form onSubmit={submitAlbum} className="studio-panel mt-6 space-y-4 p-4 sm:p-5">
            <h2 className="text-base font-semibold text-text-main">{editingAlbumId ? "Edit album" : "Add album"}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="space-y-1.5">
                <span className="text-xs text-text-secondary">Name</span>
                <input
                  value={albumForm.name}
                  onChange={(e) => setAlbumForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Is This It"
                  className="bk-field"
                  required
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-text-secondary">Year</span>
                <input
                  type="number"
                  min="1900"
                  max="3000"
                  value={albumForm.year}
                  onChange={(e) => setAlbumForm((prev) => ({ ...prev, year: e.target.value }))}
                  placeholder="2001"
                  className="bk-field"
                  required
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-text-secondary">Cover image URL</span>
                <input
                  value={albumForm.coverImageUrl}
                  onChange={(e) => setAlbumForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
                  placeholder="https://…"
                  className="bk-field"
                  required
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={savingAlbum} className="bk-cta !w-auto px-5">
                {savingAlbum ? "Saving…" : "Save album"}
              </button>
              <button type="button" onClick={closeForm} className="dash-btn px-4">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="relative mt-6">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search songs, albums or lyrics"
          aria-label="Search songs, albums or lyrics"
          className="bk-field !pl-9"
        />
      </div>

      {loading && !songs.length ? (
        <p className="mt-10 text-center text-sm text-text-secondary">Loading lyrics…</p>
      ) : groups.length === 0 ? (
        <p className="mt-10 text-center text-sm text-text-secondary">
          {search.trim() ? "No lyrics match your search." : "No albums yet. Add an album, then add songs to it."}
        </p>
      ) : (
        groups.map(({ album, songCount, songs: albumSongs }) => (
          <section key={album?._id || "none"} aria-label={formatAlbumLabel(album)} className="mt-10">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-md bg-white/[0.05]">
                <Disc3 size={20} className="text-text-secondary" aria-hidden="true" />
                {album?.coverImageUrl && (
                  <img
                    key={album.coverImageUrl}
                    src={album.coverImageUrl}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-semibold text-text-main">{album?.name || "Unknown album"}</h2>
                <p className="dashboard-meta">
                  {album && <span>{album.year}</span>}
                  <span>{plural(albumSongs.length, "song")}</span>
                </p>
              </div>
              {album && (
                <>
                  <button
                    type="button"
                    onClick={() => startNewSong(album._id)}
                    className="dash-btn dash-btn-icon"
                    title="Add song to this album"
                    aria-label={`Add song to ${album.name}`}
                  >
                    <Plus size={14} />
                  </button>
                  <RowActions
                    name={album.name}
                    onEdit={() => startAlbumEdit(album)}
                    onDelete={() => removeAlbum(album)}
                    deleteBlocked={songCount > 0 && "Delete or move this album's songs first"}
                  />
                </>
              )}
            </div>

            {albumSongs.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No songs saved for this album.</p>
            ) : (
              <ul className="dash-rows">
                {albumSongs.map((song) => (
                  <SongRow
                    key={song._id}
                    song={song}
                    search={search}
                    onEdit={() => startEdit(song)}
                    onDelete={() => removeSong(song)}
                  />
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
