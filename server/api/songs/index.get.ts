import { listRecentSongs } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  try {
    const recent = await listRecentSongs(12);
    return JSON.stringify({
      curated: CURATED_TRACKS,
      recent,
    });
  } catch (error) {
    console.error("Failed to list songs", error);
    return JSON.stringify({
      curated: CURATED_TRACKS,
      recent: [],
    });
  } finally {
  }
});
