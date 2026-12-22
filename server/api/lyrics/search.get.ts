export default defineEventHandler(async (event) => {
  const queryGet = getQuery<{ title: string; artist: string }>(event);

  const title = typeof queryGet.title === "string" ? queryGet.title.trim() : "";
  const artist =
    typeof queryGet.artist === "string" ? queryGet.artist.trim() : "";

  const query = [title, artist].filter(Boolean).join(" ");

  if (!query) {
    setResponseStatus(event, 400);
    return JSON.stringify({
      error: "Provide a song title or artist to search for lyrics.",
    });
  }

  try {
    const url = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
    const resp = await $fetch(url, {
      headers: {
        "User-Agent": "LyricType/1.0 (https://lyrictype.app)",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!resp) {
      setResponseStatus(event, 502);
      return JSON.stringify({
        error:
          "Lyrics provider temporarily unavailable. Use the Manual or LRC Editor tab to paste your lyrics.",
        results: [],
      });
    }

    const data = resp as Array<{
      id: number;
      trackName?: string;
      artistName?: string;
      albumName?: string;
      duration?: number;
      syncedLyrics?: string | null;
      plainLyrics?: string | null;
    }>;

    const results = (Array.isArray(data) ? data : [])
      .filter((item) => Boolean(item.syncedLyrics || item.plainLyrics))
      .slice(0, 8)
      .map((item) => ({
        id: item.id,
        title: item.trackName ?? title,
        artist: item.artistName ?? artist,
        album: item.albumName ?? "",
        duration: item.duration ?? 0,
        isTimestamped: Boolean(item.syncedLyrics),
        content: item.syncedLyrics || item.plainLyrics || "",
      }));

    if (results.length === 0) {
      return JSON.stringify({
        results: [],
        message:
          "No matching lyrics found in the catalog. Paste or edit lyrics manually below.",
      });
    }

    return JSON.stringify({ results });
  } catch (error) {
    setResponseStatus(event, 502);
    return JSON.stringify({
      error:
        "Could not reach the lyrics service. Please paste or type lyrics manually.",
      results: [],
    });
  }
});
