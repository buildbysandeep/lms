import { dispatchEmail, emailConfigured } from "./email-transport.js";

export async function sendMail(opts: { to: string; subject: string; text: string; html?: string }) {
  return dispatchEmail(opts);
}

export async function sendPurchaseReceiptEmail(input: {
  to: string;
  productName: string;
  amountCents: number;
}) {
  const amt = (input.amountCents / 100).toFixed(2);
  return dispatchEmail({
    to: input.to,
    subject: `Receipt: ${input.productName}`,
    text: `Thank you for your purchase.\n\nCourse: ${input.productName}\nAmount: ${amt}\n`,
  });
}

export { emailConfigured };

export {
  sendWelcomeEmail,
  sendTeacherWelcomeEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendLoginCodeEmail,
  sendTeacherApplyCodeEmail,
  sendCustomBroadcastEmail,
} from "./email-templates/index.js";
