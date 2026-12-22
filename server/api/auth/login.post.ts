export default defineEventHandler(async (event) => {
  const { email, password } = await readBody(event);
  const user = await loginWithPassword(email, password);
  await createSession(event, user.id);
  return { ok: true };
});
