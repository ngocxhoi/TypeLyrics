import { and, eq } from "drizzle-orm";
import { google } from "~~/server/utils/oauth";
import { db } from "@nuxthub/db";
import { accounts, users } from "~~/server/db/schema";
import { createSession } from "~~/server/utils/session";
import { decodeIdToken } from "arctic";

export default defineEventHandler(async (event) => {
  const { code, state } = getQuery<{ code: string; state: string }>(event);
  const savedState = getCookie(event, "oauth_state");
  const verifier = getCookie(event, "oauth_verifier");
  deleteCookie(event, "oauth_state", { path: "/" });
  deleteCookie(event, "oauth_verifier", { path: "/" });

  if (!code || !state || !savedState || !verifier || state !== savedState) {
    throw createError({ statusCode: 400, message: "State không hợp lệ" });
  }

  const tokens = await google.validateAuthorizationCode(code, verifier);
  const claims = decodeIdToken(tokens.idToken()) as {
    sub: string;
    email: string;
    email_verified: boolean;
    name?: string;
    picture?: string;
  };
  if (!claims.email_verified)
    throw createError({
      statusCode: 403,
      message: "Email chưa xác minh",
    });

  const email = claims.email.toLowerCase();

  // 1. Đã link Google trước đó
  let [row] = await db
    .select({ user: users })
    .from(accounts)
    .innerJoin(users, eq(users.id, accounts.userId))
    .where(
      and(
        eq(accounts.provider, "google"),
        eq(accounts.providerAccountId, claims.sub),
      ),
    );

  if (!row) {
    // 2. Chưa link: tìm user cùng email (Google đã xác minh email nên an toàn để link)
    let [user] = await db.select().from(users).where(eq(users.email, email));

    if (!user) {
      // 3. Hoàn toàn mới
      [user] = await db
        .insert(users)
        .values({
          uid: crypto.randomUUID(),
          email,
          name: claims.name ?? "Typist",
          emailVerified: true,
          image: claims.picture,
        })
        .returning();
    } else if (!user.emailVerified) {
      // Email đã có nhưng chưa xác minh (có thể là đăng ký mật khẩu): xác minh luôn vì Google đã xác minh
      await db
        .update(users)
        .set({ emailVerified: true })
        .where(eq(users.id, user.id));
    }

    if (!user)
      return createError({
        status: 500,
        statusText: "Khoong cos user",
      });
    await db.insert(accounts).values({
      userId: user.id,
      provider: "google",
      providerAccountId: claims.sub,
    });
    row = { user };
  }

  await createSession(event, row.user.id);
  return sendRedirect(event, "/");
});
