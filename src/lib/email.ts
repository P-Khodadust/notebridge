import { env } from "@/lib/env";

export async function sendMagicLinkEmail(to: string, url: string) {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
    console.info(`\nSign-in link for ${to}:\n${url}\n`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject: "Sign in to NoteBridge",
      text: `Open this link to sign in to NoteBridge:\n\n${url}\n\nIt works once and expires in 5 minutes. If you didn't ask for it, you can ignore this email.`,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
  }
}
