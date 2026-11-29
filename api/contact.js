// POST /api/contact — Vercel serverless function behind the contact form.
//
// The live site is deployed on Vercel as static files, so server.js (Express)
// never runs there; without this function the form got a 404 and no email
// was ever sent. Vercel runs every file in api/ as a function automatically.
const { validate, sendContactMail, isConfigured } = require('../lib/contact-mail');

// Best-effort rate limit: 5 messages per IP per 10 minutes. Kept in memory,
// so it only applies within one running function instance — enough to stop
// someone hammering the form, not a hard guarantee.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Too many requests. Please try again later.' });
  }

  // Vercel parses JSON bodies; fall back to parsing a raw string just in case.
  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const data = validate(body);
  if (data.error) return res.status(400).json({ ok: false, error: data.error });

  if (!isConfigured()) {
    console.error('[contact] SMTP_USER / SMTP_PASS are not set in the Vercel environment variables.');
    return res.status(500).json({ ok: false, error: 'Could not send message. Please email support@qr4emergency.com directly.' });
  }

  try {
    await sendContactMail(data);
    return res.status(200).json({ ok: true });
  } catch (err) {
    // EAUTH here means Gmail rejected SMTP_USER / SMTP_PASS (app password revoked or wrong).
    console.error('[contact] send failed:', err && (err.code || ''), err && (err.response || err.message));
    return res.status(500).json({ ok: false, error: 'Could not send message. Please email support@qr4emergency.com directly.' });
  }
};
