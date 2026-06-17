import { dispatchEmail } from "../email-transport.js";
import { emailButton, emailCodeBlock, emailLayout, emailMuted } from "./layout.js";

export async function sendWelcomeEmail(input: { to: string; name: string }) {
  const html = emailLayout(
    "Welcome!",
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <p style="color:#334155;line-height:1.6">We're thrilled to have you on board. Explore courses, track your progress, and start learning today.</p>
     ${emailMuted("Happy learning!")}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: "Welcome — Excilling LMS",
    text: `Hi ${input.name},\n\nWelcome to Excilling LMS! Start exploring courses today.\n`,
    html,
  });
}

export async function sendTeacherWelcomeEmail(input: { to: string; name: string }) {
  const html = emailLayout(
    "Welcome, instructor!",
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <p style="color:#334155;line-height:1.6">Your instructor account is ready. You can start building courses right away. Once your profile is verified, you'll be able to publish and reach students worldwide.</p>
     ${emailMuted("We're excited to see what you'll teach!")}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: "Welcome to the instructor community",
    text: `Hi ${input.name},\n\nWelcome! Your instructor account is ready. Start building courses in your dashboard.\n`,
    html,
  });
}

export async function sendVerificationEmail(input: { to: string; name: string; verifyUrl: string }) {
  const html = emailLayout(
    "Verify your email",
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <p style="color:#334155;line-height:1.6">Please confirm your email address to unlock your account.</p>
     ${emailButton("Verify email", input.verifyUrl)}
     ${emailMuted(`Or copy this link: ${input.verifyUrl}<br/>This link expires in 24 hours.`)}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: "Verify your email — Excilling LMS",
    text: `Hi ${input.name},\n\nVerify your email:\n${input.verifyUrl}\n`,
    html,
  });
}

export async function sendPasswordResetEmail(input: { to: string; name: string; resetUrl: string }) {
  const html = emailLayout(
    "Reset your password",
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <p style="color:#334155;line-height:1.6">We received a request to reset your password. Click below to choose a new one.</p>
     ${emailButton("Reset password", input.resetUrl)}
     ${emailMuted(`This link expires in 1 hour. If you didn't request this, ignore this email.`)}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: "Reset your password — Excilling LMS",
    text: `Hi ${input.name},\n\nReset your password:\n${input.resetUrl}\n`,
    html,
  });
}

export async function sendLoginCodeEmail(input: { to: string; name: string; code: string }) {
  const html = emailLayout(
    "Your sign-in code",
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <p style="color:#334155;line-height:1.6">Use this code to complete your sign-in:</p>
     ${emailCodeBlock(input.code)}
     ${emailMuted("This code expires in 10 minutes. Never share it with anyone.")}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: `${input.code} is your sign-in code`,
    text: `Hi ${input.name},\n\nYour sign-in code: ${input.code}\n\nExpires in 10 minutes.\n`,
    html,
  });
}

export async function sendTeacherApplyCodeEmail(input: { to: string; code: string }) {
  const html = emailLayout(
    "Verify your email to apply",
    `<p style="color:#334155;line-height:1.6">Enter this code to continue your instructor application:</p>
     ${emailCodeBlock(input.code)}
     ${emailMuted("This code expires in 10 minutes.")}`,
  );
  return dispatchEmail({
    to: input.to,
    subject: `${input.code} — verify email for instructor application`,
    text: `Your verification code: ${input.code}\n\nExpires in 10 minutes.\n`,
    html,
  });
}

export async function sendCustomBroadcastEmail(input: {
  to: string;
  name: string;
  subject: string;
  body: string;
}) {
  const html = emailLayout(
    input.subject,
    `<p style="color:#334155;line-height:1.6">Hi ${input.name},</p>
     <div style="color:#334155;line-height:1.6">${input.body.replace(/\n/g, "<br/>")}</div>`,
  );
  return dispatchEmail({
    to: input.to,
    subject: input.subject,
    text: `Hi ${input.name},\n\n${input.body}\n`,
    html,
  });
}
