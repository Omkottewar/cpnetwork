require('dotenv').config();

const path = require('path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

const {
  SMTP_HOST = 'smtp.gmail.com',
  SMTP_PORT = '465',
  SMTP_SECURE = 'true',
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM = '"QR 4 Emergency Support" <support@qr4emergency.com>',
  MAIL_TO = 'benayak.qr4emergency@gmail.com',
} = process.env;

if (!SMTP_USER || !SMTP_PASS) {
  console.warn(
    '[server] SMTP_USER / SMTP_PASS are not set. Copy .env.example to .env and fill them in before sending mail.'
  );
}

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT),
  secure: SMTP_SECURE === 'true',
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: true, limit: '20kb' }));

const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please try again later.' },
});

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const isEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
const isIndianMobile = (val) => /^[6-9]\d{9}$/.test(val);

app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const firstName = (req.body.firstName || '').trim();
    const lastName  = (req.body.lastName  || '').trim();
    const email     = (req.body.email     || '').trim();
    const mobile    = (req.body.mobile    || '').trim();
    const message   = (req.body.message   || '').trim();

    if (!firstName || !lastName) {
      return res.status(400).json({ ok: false, error: 'Name is required.' });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Invalid email address.' });
    }
    if (!isIndianMobile(mobile)) {
      return res.status(400).json({ ok: false, error: 'Invalid 10-digit mobile number.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ ok: false, error: 'Message must be at least 10 characters.' });
    }

    const subject = `QR 4 Emergency — Enquiry from ${firstName} ${lastName}`;

    const textBody =
      `New enquiry from the QR 4 Emergency contact form\n\n` +
      `First Name: ${firstName}\n` +
      `Last Name: ${lastName}\n` +
      `Mobile: ${mobile}\n` +
      `Email: ${email}\n\n` +
      `Message:\n${message}\n`;

    const htmlBody = `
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

    await transporter.sendMail({
      from: MAIL_FROM,
      to: MAIL_TO,
      replyTo: `"${firstName} ${lastName}" <${email}>`,
      subject,
      text: textBody,
      html: htmlBody,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('[contact] send failed:', err);
    res.status(500).json({ ok: false, error: 'Could not send message. Please try again later.' });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use(express.static(path.join(__dirname), { extensions: ['html'] }));

app.listen(PORT, () => {
  console.log(`[server] QR 4 Emergency running on http://localhost:${PORT}`);
});
