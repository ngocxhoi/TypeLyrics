import { getFavoritesForUid, getOrCreateUser } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  try {
    const req = await readBody(event);
    await getOrCreateUser(req.user!.email ?? "", req.user!.name);

    const favorites = await getFavoritesForUid(req.user!.uid);

    return JSON.stringify({ favorites });
  } catch (error) {
    console.error("Get favorites error:", error);
    setResponseStatus(event, 500);
    return JSON.stringify({ error: "Failed to load favorite songs." });
  } finally {
  }
});
