import type { H3Event } from "h3";
import { and, gt, eq } from "drizzle-orm";
import { db } from "@nuxthub/db";
import { sessions, users } from "~~/server/db/schema";

const SESSION_DAYS = 30;
const COOKIE = "session";

export async function createSession(event: H3Event, userId: number) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });

  setCookie(event, COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentUser(event: H3Event) {
  const token = getCookie(event, COOKIE);
  if (!token) return null;

  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())),
    );

  return row?.user ?? null;
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, COOKIE);
  console.log("TOKEN: ", token);
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  deleteCookie(event, COOKIE, { path: "/" });
}

export async function requireUser(event: H3Event) {
  const user = await getCurrentUser(event);
  if (!user)
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  return user;
}
