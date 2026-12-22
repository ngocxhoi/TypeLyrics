import { toggleFavoriteSongForUid } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const songId = Number(getRouterParam(event, "songId"));

  if (!Number.isInteger(songId) || songId <= 0) {
    setResponseStatus(event, 400);
    return JSON.stringify({ error: "Invalid song ID." });
  }

  try {
    const user = event.context.user;
    const result = await toggleFavoriteSongForUid(user!.email ?? "", songId);
    return JSON.stringify(result);
  } catch (error) {
    console.error("Toggle favorite error:", error);
    setResponseStatus(event, 500);
    JSON.stringify({ error: "Failed to update favorite status." });
  }
});
