// Local development server: serves the site and the contact form API.
//
// In production the site is on Vercel, which serves the files directly and
// runs api/contact.js for the form. Both use the same lib/contact-mail.js.
require('dotenv').config();

const path = require('path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { validate, sendContactMail, isConfigured } = require('./lib/contact-mail');

const app = express();
const PORT = process.env.PORT || 3000;

if (!isConfigured()) {
  console.warn(
    '[server] SMTP_USER / SMTP_PASS are not set. Copy .env.example to .env and fill them in before sending mail.'
  );
}

app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: true, limit: '20kb' }));

const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please try again later.' },
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  const data = validate(req.body);
  if (data.error) return res.status(400).json({ ok: false, error: data.error });
  try {
    await sendContactMail(data);
    res.json({ ok: true });
  } catch (err) {
    console.error('[contact] send failed:', err);
    res.status(500).json({ ok: false, error: 'Could not send message. Please try again later.' });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, mail: isConfigured() ? 'configured' : 'missing SMTP_USER/SMTP_PASS' }));

app.use(express.static(path.join(__dirname), { extensions: ['html'] }));

app.listen(PORT, () => {
  console.log(`[server] QR 4 Emergency running on http://localhost:${PORT}`);
});
