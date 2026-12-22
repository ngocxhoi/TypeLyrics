import { getCurrentUser } from "~~/server/utils/session";

export default defineEventHandler(async (event) => {
  return { user: await getCurrentUser(event) };
});
