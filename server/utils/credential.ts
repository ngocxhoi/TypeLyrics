import { hash, verify } from "@node-rs/argon2";
import { and, eq } from "drizzle-orm";
import { db } from "@nuxthub/db";
import { accounts, users } from "~~/server/db/schema";

export async function registerWithPassword(
  email: string,
  password: string,
  name: string,
) {
  const normalized = email.trim().toLowerCase();
  const passwordHash = await hash(password);

  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ email: normalized, name })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (!user)
      throw createError({ statusCode: 409, statusMessage: "Email đã tồn tại" });

    await tx.insert(accounts).values({
      userId: user.id,
      provider: "credential",
      providerAccountId: normalized,
      passwordHash,
    });
    return user;
  });
}

export async function loginWithPassword(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const [row] = await db
    .select({ user: users, passwordHash: accounts.passwordHash })
    .from(accounts)
    .innerJoin(users, eq(users.id, accounts.userId))
    .where(
      and(
        eq(accounts.provider, "credential"),
        eq(accounts.providerAccountId, normalized),
      ),
    );

  if (!row) {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden",
      message: "Email chưa được tạo!",
    });
  }

  if (!row.user.emailVerified) {
    await sendVerificationEmail(row.user);
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden",
      message: "Email chưa được xác minh! Hãy kiểm tra email của bạn!",
    });
  }

  // Hash giả để verify luôn tốn thời gian, tránh lộ email tồn tại
  const DUMMY_HASH = await hash("dummy-password-for-timing");

  const valid = await verify(row?.passwordHash ?? DUMMY_HASH, password);
  if (!row || !valid) {
    throw createError({
      statusCode: 401,
      statusMessage: "Email hoặc mật khẩu không đúng",
    });
  }
  return row.user;
}
