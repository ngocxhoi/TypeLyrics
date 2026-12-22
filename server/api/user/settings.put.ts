import { upsertSettingsForUid } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  try {
    const user = event.context.user;
    const settings = await upsertSettingsForUid(user!.email ?? "", body ?? {});
    return JSON.stringify({ settings });
  } catch (error) {
    console.error("Save settings error:", error);
    return JSON.stringify({ error: "Failed to save settings." });
  }
});
