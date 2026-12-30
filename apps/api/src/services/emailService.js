import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let smtpTransporter = null;

function getSmtpTransporter() {
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    });
  }
  return smtpTransporter;
}

/**
 * Provider-independent Email Adapter: `console` | `smtp` | `resend`.
 */
export async function sendEmail({ to, subject, text, html }) {
  if (!to || !subject) return { delivered: false, reason: 'Missing recipient or subject' };

  if (env.EMAIL_PROVIDER === 'smtp') {
    if (!env.SMTP_HOST) {
      throw new Error('SMTP_HOST is required when EMAIL_PROVIDER=smtp');
    }
    const transporter = getSmtpTransporter();
    const info = await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true, provider: 'smtp', messageId: info.messageId };
  }

  if (env.EMAIL_PROVIDER === 'resend') {
    if (!env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is required when EMAIL_PROVIDER=resend');
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        text,
        html,
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Resend API error: ${body || response.statusText}`);
    }
    const data = await response.json();
    return { delivered: true, provider: 'resend', messageId: data.id };
  }

  // Console fallback for local development & tests (never logs passwords)
  if (!env.isTest) {
    console.log(`\n[EMAIL:console] To: ${to} | Subject: ${subject}\n${text || ''}\n`);
  }
  return { delivered: true, provider: 'console' };
}

export async function sendVerificationEmail(user, verifyUrl) {
  return sendEmail({
    to: user.email,
    subject: 'Verify your NearBite email address',
    text: `Hi ${user.name},\n\nPlease verify your email address for NearBite by opening this link:\n${verifyUrl}\n\nThis link expires in 24 hours. If you did not create an account, you can ignore this email.`,
  });
}

export async function sendPasswordResetEmail(user, resetUrl) {
  return sendEmail({
    to: user.email,
    subject: 'Reset your NearBite password',
    text: `Hi ${user.name},\n\nReset your NearBite password using this link:\n${resetUrl}\n\nThis link expires in 1 hour. If you did not request a reset, you can ignore this email.`,
  });
}
