import { getSettingsForUid } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  try {
    const user = event.context.user;
    const settings = await getSettingsForUid(user!.id);
    return JSON.stringify({ settings });
  } catch (error) {
    console.error("Get settings error:", error);
    return JSON.stringify({ error: "Failed to load settings." });
  } finally {
  }
});
