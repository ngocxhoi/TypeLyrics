import { getSongByYouTubeId, upsertSong } from "~~/server/db/repository";
import {
  checkRateLimit,
  fetchYouTubeMetadata,
  seedCuratedTrackIfNeeded,
} from "~~/server/utils/youtube";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed) {
    setResponseStatus(event, 400);
    return {
      error:
        "Invalid YouTube URL. Supported formats: youtube.com/watch?v=..., youtu.be/..., or youtube.com/embed/...",
    };
  }

  try {
    const seeded = await seedCuratedTrackIfNeeded(parsed.videoId);
    if (seeded) {
      return JSON.stringify(seeded);
    }

    const existing = await getSongByYouTubeId(parsed.videoId);
    if (existing) {
      return JSON.stringify(existing);
    }

    const metadata = await fetchYouTubeMetadata(parsed.videoId);
    const song = await upsertSong(metadata);
    return JSON.stringify({
      song,
      lyrics: null,
      lines: [],
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to resolve YouTube video metadata.";
    setResponseStatus(event, 422);
    return JSON.stringify({ error: message, videoId: parsed.videoId });
  }
});
