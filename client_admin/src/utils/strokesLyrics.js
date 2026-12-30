// Saved lyrics mark line breaks as real newlines, a literal "\n" or a literal "/n".
export const formatLyric = (lyric) =>
  String(lyric || "")
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\/n/g, "\n");

// Blank lines and line breaks are not counted; spaces and punctuation are.
export const getLyricStats = (lyric) => {
  const lines = formatLyric(lyric)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text) => ({ text, chars: text.length }));
  const totalChars = lines.reduce((sum, line) => sum + line.chars, 0);
  return { lines, totalChars, avgChars: lines.length ? Math.round(totalChars / lines.length) : 0 };
};

// Albums in the order given, each with its matching songs. Songs without a known album come last.
export const groupSongsByAlbum = (albums, songs, search = "") => {
  const q = search.toLowerCase().trim();
  const matches = (value) => formatLyric(value).toLowerCase().includes(q);
  const known = new Set(albums.map((album) => album._id));
  const pick = (list, albumMatches) =>
    q && !albumMatches ? list.filter((song) => matches(song.title) || (song.lyrics || []).some(matches)) : list;

  const groups = albums.map((album) => {
    const all = songs.filter((song) => song.album?._id === album._id);
    return { album, songCount: all.length, songs: pick(all, matches(album.name)) };
  });
  const orphans = songs.filter((song) => !known.has(song.album?._id));
  if (orphans.length) groups.push({ album: null, songCount: orphans.length, songs: pick(orphans, false) });

  return q ? groups.filter((g) => g.songs.length || (g.album && matches(g.album.name))) : groups;
};
