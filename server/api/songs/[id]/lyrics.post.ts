import { getOrCreateUser, saveLyricsForSong } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const songId = getRouterParam(event, "id");

  if (!Number.isInteger(Number(songId)) || Number(songId) < 0) {
    setResponseStatus(event, 400);
    return JSON.stringify({
      error: "Invalid song ID",
    });
  }

  const body = await readBody(event);
  const rawContent =
    typeof body?.content === "string" ? sanitizeLyricsInput(body.content) : "";
  const language =
    typeof body?.language === "string" ? body.language.slice(0, 16) : "en";
  const source =
    typeof body?.source === "string" ? body.source.slice(0, 32) : "manual";

  const parsed = parseLyrics(rawContent);
  if (parsed.lines.length === 0) {
    setResponseStatus(event, 400);
    return JSON.stringify({
      error: "Please provide at least one line of lyrics.",
    });
  }

  try {
    let dbUserId: number | null = null;
    const user = event.context.user;
    if (user) {
      const userdb = await getOrCreateUser(user.email ?? "", user.name);
      dbUserId = userdb ? userdb.id : null;
    }

    const saved = await saveLyricsForSong({
      songId: Number(songId),
      userId: dbUserId,
      rawContent,
      language,
      source,
    });

    return JSON.stringify(saved);
  } catch (error) {
    console.error("Save lyrics error:", error);
    setResponseStatus(event, 500);
    return JSON.stringify({ error: "Failed to save lyrics." });
  }
});
