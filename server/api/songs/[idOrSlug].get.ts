import {
  getSongByYouTubeId,
  getSongWithLatestLyrics,
} from "~~/server/db/repository";
import { seedCuratedTrackIfNeeded } from "~~/server/utils/youtube";

export default defineEventHandler(async (event) => {
  const idOrSlug = getRouterParam(event, "idOrSlug");
  try {
    if (!idOrSlug) throw Error("You should provide id or slug");
    const curatedSeeded = await seedCuratedTrackIfNeeded(idOrSlug);
    if (curatedSeeded) return JSON.stringify(curatedSeeded);

    const numericId = Number(idOrSlug);
    if (Number.isInteger(numericId) && numericId > 0) {
      const record = await getSongWithLatestLyrics(numericId);
      if (record) return JSON.stringify(record);
    }

    const videoId = extractYouTubeVideoId(idOrSlug);
    if (videoId) {
      const byVid = await getSongByYouTubeId(videoId);
      if (byVid) return JSON.stringify(byVid);
    }

    setResponseStatus(event, 400);
    return JSON.stringify({ error: "Song not found" });
  } catch (error) {
    setResponseStatus(event, 500);
    return JSON.stringify({
      error: "Failed to load song.",
    });
  } finally {
  }
});
