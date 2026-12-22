import type { H3Event } from "#imports";
import { and, eq, isNull, gt } from "drizzle-orm";
import { db } from "@nuxthub/db";
import { accounts, authTokens, users, sessions } from "~~/server/db/schema";
import { hash } from "@node-rs/argon2";
import { randomToken, sha256 } from "./crypto";

export async function issueToken(
  userId: number,
  type: "verify_email" | "reset_password",
  minutes: number,
) {
  const token = randomToken();
  await db.insert(authTokens).values({
    userId,
    type,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + minutes * 60_000),
  });
  return token; // chỉ gửi qua email, không lưu
}

// Dùng một lần: đánh dấu usedAt trong cùng câu update để chống race
export async function consumeToken(
  token: string,
  type: "verify_email" | "reset_password",
) {
  const [row] = await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(authTokens.tokenHash, sha256(token)),
        eq(authTokens.type, type),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, new Date()),
      ),
    )
    .returning();
  return row ?? null;
}

export async function verifyEmail(event: H3Event, token: string) {
  const row = await consumeToken(token, "verify_email");
  if (!row)
    throw createError({
      statusCode: 400,
      statusMessage: "Link không hợp lệ hoặc đã hết hạn",
    });
  const [user] = await db
    .update(users)
    .set({ emailVerified: true })
    .where(eq(users.id, row.userId))
    .returning();

  await createSession(event, user!.id);
}

export async function resetPassword(token: string, newPassword: string) {
  const row = await consumeToken(token, "reset_password");
  if (!row)
    throw createError({
      statusCode: 400,
      statusMessage: "Link không hợp lệ hoặc đã hết hạn",
    });
  const passwordHash = await hash(newPassword);
  await db
    .update(accounts)
    .set({ passwordHash })
    .where(
      and(eq(accounts.userId, row.userId), eq(accounts.provider, "credential")),
    );
  await db.delete(sessions).where(eq(sessions.userId, row.userId)); // đăng xuất mọi thiết bị
}
