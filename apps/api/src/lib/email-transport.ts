import { env } from "../env.js";

function resendConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export function emailConfigured(): boolean {
  return resendConfigured();
}

export async function dispatchEmail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  if (!resendConfigured()) {
    if (env.NODE_ENV === "development") {
      console.info("[email skipped — Resend not configured]", opts.to, opts.subject);
    }
    return { sent: false as const };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [opts.to],
        subject: opts.subject,
        text: opts.text,
        html: opts.html ?? opts.text.replace(/\n/g, "<br/>"),
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[Resend] send failed", res.status, detail.slice(0, 300));
      return { sent: false as const };
    }
    return { sent: true as const };
  } catch (err) {
    console.error("[Resend] send error", err instanceof Error ? err.message : err);
    return { sent: false as const };
  }
}
