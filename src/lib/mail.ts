import "server-only";
import { db } from "@/lib/db";

export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

/** Sends an email. Without a provider, the message waits in the admin outbox so the store can be tried. */
export async function sendMail(message: { to: string; subject: string; text: string }) {
  if (!mailConfigured()) {
    await db.outboxEmail.create({ data: message });
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, ...message }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Email provider answered ${response.status}`);
}

/** For messages that must not undo work that has already been saved. */
export async function trySendMail(message: { to: string; subject: string; text: string }) {
  try {
    await sendMail(message);
  } catch (error) {
    console.error("Email was not sent:", error instanceof Error ? error.message : "unknown error");
  }
}
