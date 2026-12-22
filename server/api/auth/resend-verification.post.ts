import { and, eq } from "drizzle-orm";
import { db } from "@nuxthub/db";
import { users } from "~~/server/db/schema";
import { sendVerificationEmail } from "~~/server/utils/resend/email-verification";

export default defineEventHandler(async (event) => {
  const { email } = await readBody<{ email: string }>(event);
  const normalized = (email ?? "").trim().toLowerCase();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized));

  // Luôn trả về ok để không lộ email nào đã đăng ký
  if (user && !user.emailVerified) {
    try {
      await sendVerificationEmail(user);
    } catch (err) {
      // Bỏ qua lỗi cooldown hoặc lỗi gửi mail, không báo ra ngoài
      console.warn("[resend-verification]", err);
    }
  }

  return { ok: true };
});
