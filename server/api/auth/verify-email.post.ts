import { verifyEmail } from "~~/server/utils/auth-tokens";

export default defineEventHandler(async (event) => {
  const { token } = await readBody<{ token: string }>(event);
  if (!token)
    throw createError({ statusCode: 400, statusMessage: "Thiếu token" });

  await verifyEmail(event, token);
  return { ok: true };
});
