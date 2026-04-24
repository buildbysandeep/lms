import nodemailer from "nodemailer";
import { env } from "../env.js";

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (!env.SMTP_HOST || !env.SMTP_FROM) return null;
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });
  return transporter;
}

export async function sendMail(opts: { to: string; subject: string; text: string; html?: string }) {
  const tx = getTransporter();
  if (!tx) {
    if (env.NODE_ENV === "development") {
      console.info("[email skipped — no SMTP]", opts.to, opts.subject);
    }
    return { sent: false as const };
  }
  await tx.sendMail({
    from: env.SMTP_FROM,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html ?? opts.text.replace(/\n/g, "<br/>"),
  });
  return { sent: true as const };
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
