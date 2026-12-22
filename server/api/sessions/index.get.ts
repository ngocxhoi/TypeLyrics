import { getSessionsForUid } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  try {
    const user = event.context.user;
    const sessions = await getSessionsForUid(user!.id);
    return JSON.stringify({ sessions });
  } catch (error) {
    console.error("Get sessions error:", error);
    return JSON.stringify({ error: "Failed to load typing history." });
  }
});
