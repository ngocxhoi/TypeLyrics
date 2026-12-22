import { createTypingSessionRecord } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  try {
    const user = event.context.user;
    const songId = Number(body?.songId);
    if (!Number.isInteger(songId) || songId <= 0) {
      setResponseStatus(event, 400);
      return JSON.stringify({ error: "Invalid song ID." });
    }

    const created = await createTypingSessionRecord({
      userId: user.id,
      songId,
      lyricsId: typeof body?.lyricsId === "number" ? body.lyricsId : null,
      typingMode: String(body?.typingMode ?? "full").slice(0, 32),
      duration: Math.max(0, Math.round(Number(body?.duration ?? 0))),
      wpm: Math.max(0, Math.round(Number(body?.wpm ?? 0))),
      rawWpm: Math.max(0, Math.round(Number(body?.rawWpm ?? 0))),
      maxWpm: Math.max(0, Math.round(Number(body?.maxWpm ?? 0))),
      accuracy: Math.min(100, Math.max(0, Number(body?.accuracy ?? 100))),
      correctChars: Math.max(0, Math.round(Number(body?.correctChars ?? 0))),
      incorrectChars: Math.max(
        0,
        Math.round(Number(body?.incorrectChars ?? 0)),
      ),
      totalChars: Math.max(0, Math.round(Number(body?.totalChars ?? 0))),
      completionPct: Math.min(
        100,
        Math.max(0, Number(body?.completionPct ?? 100)),
      ),
      wpmTimeline:
        typeof body?.wpmTimeline === "string"
          ? body.wpmTimeline
          : JSON.stringify(body?.wpmTimeline ?? []),
    });

    setResponseStatus(event, 201);
    return JSON.stringify({ session: created });
  } catch (error) {
    console.error("Create session error:", error);
    return JSON.stringify({ error: "Failed to save typing session." });
  }
});
