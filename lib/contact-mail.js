// Contact-form email, shared by:
//   • api/contact.js — the Vercel serverless function used on the live site
//   • server.js      — the Express server for running the site locally
//
// Configuration comes from environment variables (see .env.example). On
// Vercel these must be set in Project → Settings → Environment Variables;
// the .env file is not deployed.
const nodemailer = require('nodemailer');

const env = () => ({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 465),
  secure: (process.env.SMTP_SECURE || 'true') === 'true',
  user: process.env.SMTP_USER,
  // Google shows app passwords in groups ("abcd efgh ijkl mnop"); the
  // spaces are not part of the password, so strip them.
  pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''),
  from: process.env.MAIL_FROM || '"QR 4 Emergency Support" <support@qr4emergency.com>',
  to: process.env.MAIL_TO || 'support@qr4emergency.com',
});

let transporter;
function getTransporter() {
  if (!transporter) {
    const c = env();
    transporter = nodemailer.createTransport({
      host: c.host,
      port: c.port,
      secure: c.secure,
      auth: { user: c.user, pass: c.pass },
    });
  }
  return transporter;
}

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const isEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
const isIndianMobile = (val) => /^[6-9]\d{9}$/.test(val);
// Header values must not contain line breaks (header injection).
const oneLine = (val) => String(val).replace(/[\r\n]+/g, ' ').trim();

/** Returns { firstName, lastName, email, mobile, message } or { error }. */
function validate(body = {}) {
  const firstName = oneLine(body.firstName || '').slice(0, 60);
  const lastName = oneLine(body.lastName || '').slice(0, 60);
  const email = oneLine(body.email || '').slice(0, 200);
  // Same normalisation as the page: "+91 98765-43210" / "09876543210" -> "9876543210".
  let mobile = String(body.mobile || '').replace(/\D/g, '');
  if (mobile.length === 12 && mobile.startsWith('91')) mobile = mobile.slice(2);
  else if (mobile.length === 11 && mobile.startsWith('0')) mobile = mobile.slice(1);
  const message = String(body.message || '').trim().slice(0, 5000);

  if (!firstName || !lastName) return { error: 'Name is required.' };
  if (!isEmail(email)) return { error: 'Invalid email address.' };
  if (!isIndianMobile(mobile)) return { error: 'Invalid 10-digit mobile number.' };
  if (message.length < 10) return { error: 'Message must be at least 10 characters.' };
  return { firstName, lastName, email, mobile, message };
}

/** True when SMTP credentials are present (used to fail fast with a clear log). */
function isConfigured() {
  const c = env();
  return Boolean(c.user && c.pass);
}

async function sendContactMail({ firstName, lastName, email, mobile, message }) {
  const c = env();
  const subject = `QR 4 Emergency — Enquiry from ${firstName} ${lastName}`;

  const text =
    `New enquiry from the QR 4 Emergency contact form\n\n` +
    `First Name: ${firstName}\n` +
    `Last Name: ${lastName}\n` +
    `Mobile: ${mobile}\n` +
    `Email: ${email}\n\n` +
    `Message:\n${message}\n`;

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 16px;color:#0a2540;">New enquiry — QR 4 Emergency</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;color:#0f172a;">
        <tr><td style="padding:6px 0;width:140px;color:#64748b;">First name</td><td><strong>${escapeHtml(firstName)}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Last name</td><td><strong>${escapeHtml(lastName)}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Mobile</td><td><strong>${escapeHtml(mobile)}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#64748b;">Email</td><td><strong>${escapeHtml(email)}</strong></td></tr>
      </table>
      <h3 style="margin:20px 0 8px;color:#0a2540;font-size:14px;">Message</h3>
      <p style="white-space:pre-wrap;background:#f8fafc;padding:12px;border-radius:8px;font-size:14px;color:#0f172a;">${escapeHtml(message)}</p>
    </div>`;

  await getTransporter().sendMail({
    from: c.from,
    to: c.to,
    replyTo: { name: `${firstName} ${lastName}`, address: email },
    subject,
    text,
    html,
  });
}

module.exports = { validate, sendContactMail, isConfigured };
