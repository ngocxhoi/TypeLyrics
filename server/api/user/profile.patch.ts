import { updateUserName } from "~~/server/db/repository";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const user = event.context.user;

  try {
    const name = typeof body?.name === "string" ? body.name : "";
    const updated = await updateUserName(user!.id, name);
    if (!updated) {
      setResponseStatus(event, 404);
      return JSON.stringify({ error: "Profile not found." });
    }
    return JSON.stringify({ user: updated });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Failed to update profile.";
    setResponseStatus(event, 400);
    return JSON.stringify({ error: msg });
  } finally {
  }
});
