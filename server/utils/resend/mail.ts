import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  // Dev: không có API key thì in ra console
  if (!resend) {
    console.info(
      `[mail:dev] to=${opts.to} subject=${opts.subject}\n${opts.text}`,
    );
    return;
  }

  const { error } = await resend.emails.send({
    from: process.env.MAIL_FROM!,
    to: opts.to ?? "ngocxhoi.dev@gmail.com",
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });

  if (error) {
    console.error("[mail] send failed", error);
    throw createError({
      statusCode: 502,
      statusMessage: "Không gửi được email",
    });
  }
}
