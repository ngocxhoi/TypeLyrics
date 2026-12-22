export default defineEventHandler(async (event) => {
  const { email, password, name } = await readBody(event);
  const user = await registerWithPassword(email, password, name);
  await sendVerificationEmail(user);
  return { ok: true };
});
