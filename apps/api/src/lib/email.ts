import { env } from "../env.js";

/**
 * Transactional email via Resend (https://resend.com).
 * Configure RESEND_API_KEY + EMAIL_FROM to enable sending. When unconfigured,
 * sending is a safe no-op (logged in development) so the app works without email.
 */
function resendConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export async function sendMail(opts: { to: string; subject: string; text: string; html?: string }) {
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

export async function sendPurchaseReceiptEmail(input: {
  to: string;
  productName: string;
  amountCents: number;
}) {
  const amt = (input.amountCents / 100).toFixed(2);
  return sendMail({
    to: input.to,
    subject: `Receipt: ${input.productName}`,
    text: `Thank you for your purchase.\n\nCourse: ${input.productName}\nAmount: ${amt}\n`,
  });
}

const APP_NAME = "Excilling LMS";

/** Whether outbound email is actually configured (vs. dev no-op). */
export function emailConfigured(): boolean {
  return resendConfigured();
}

function button(label: string, url: string): string {
  return `<a href="${url}" style="display:inline-block;background:#004ac6;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700">${label}</a>`;
}

export async function sendWelcomeEmail(input: { to: string; name: string }) {
  return sendMail({
    to: input.to,
    subject: `Welcome to ${APP_NAME}!`,
    text: `Hi ${input.name},\n\nWelcome to ${APP_NAME} — we're thrilled to have you. Start exploring courses and learning today.\n\nHappy learning,\nThe ${APP_NAME} team`,
    html: `<p>Hi ${input.name},</p><p>Welcome to <strong>${APP_NAME}</strong> — we're thrilled to have you. Start exploring courses and learning today.</p><p>Happy learning,<br/>The ${APP_NAME} team</p>`,
  });
}

export async function sendVerificationEmail(input: { to: string; name: string; verifyUrl: string }) {
  return sendMail({
    to: input.to,
    subject: `Verify your email — ${APP_NAME}`,
    text: `Hi ${input.name},\n\nPlease verify your email address by opening this link:\n${input.verifyUrl}\n\nThis link expires in 24 hours. If you didn't create an account, you can ignore this email.`,
    html: `<p>Hi ${input.name},</p><p>Please verify your email address to unlock your account:</p><p>${button(
      "Verify email",
      input.verifyUrl,
    )}</p><p style="color:#666;font-size:13px">Or paste this link into your browser:<br/>${input.verifyUrl}</p><p style="color:#666;font-size:13px">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>`,
  });
}

export async function sendPasswordResetEmail(input: { to: string; name: string; resetUrl: string }) {
  return sendMail({
    to: input.to,
    subject: `Reset your password — ${APP_NAME}`,
    text: `Hi ${input.name},\n\nWe received a request to reset your password. Open this link to choose a new one:\n${input.resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, you can safely ignore this email.`,
    html: `<p>Hi ${input.name},</p><p>We received a request to reset your password.</p><p>${button(
      "Reset password",
      input.resetUrl,
    )}</p><p style="color:#666;font-size:13px">Or paste this link into your browser:<br/>${input.resetUrl}</p><p style="color:#666;font-size:13px">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>`,
  });
}
