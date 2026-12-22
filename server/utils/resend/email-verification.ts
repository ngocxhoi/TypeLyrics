import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@nuxthub/db";
import { authTokens } from "~~/server/db/schema";
import { issueToken } from "../auth-tokens";
import { sendMail } from "./mail";

const COOLDOWN_MS = 60_000;
const TOKEN_MINUTES = 60;

export async function sendVerificationEmail(user: {
  id: number;
  email: string;
  name: string;
}) {
  // Chống spam: không gửi lại trong 60 giây
  const [last] = await db
    .select({ createdAt: authTokens.createdAt })
    .from(authTokens)
    .where(
      and(eq(authTokens.userId, user.id), eq(authTokens.type, "verify_email")),
    )
    .orderBy(desc(authTokens.createdAt))
    .limit(1);

  if (last && Date.now() - last.createdAt.getTime() < COOLDOWN_MS) {
    throw createError({
      statusCode: 429,
      statusMessage: "Vui lòng đợi trước khi gửi lại",
    });
  }

  // Vô hiệu hóa các token xác minh cũ còn hiệu lực
  await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(authTokens.userId, user.id),
        eq(authTokens.type, "verify_email"),
        isNull(authTokens.usedAt),
      ),
    );

  const token = await issueToken(user.id, "verify_email", TOKEN_MINUTES);

  // Link trỏ tới trang frontend, trang này sẽ gọi API. Không verify trực tiếp
  // trên GET vì các trình quét link trong mail có thể tự mở URL.
  const link = `${process.env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;

  await sendMail({
    to: user.email,
    subject: "Xác minh email của bạn",
    text: `Xin chào ${user.name},\n\nMở link sau để xác minh email (có hiệu lực ${TOKEN_MINUTES} phút):\n${link}\n\nNếu bạn không đăng ký, hãy bỏ qua mail này.`,
    html: `
      <p>Xin chào ${user.name},</p>
      <p>Bấm nút bên dưới để xác minh email (có hiệu lực ${TOKEN_MINUTES} phút):</p>
      <p><a href="${link}" style="padding:10px 16px;background:#111;color:#fff;text-decoration:none;border-radius:6px">Xác minh email</a></p>
      <p>Nếu bạn không đăng ký, hãy bỏ qua mail này.</p>
    `,
  });
}
