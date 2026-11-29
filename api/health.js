// GET /api/health — quick check that the Vercel functions are deployed.
// "mail" says whether SMTP credentials are set (not whether they are valid).
const { isConfigured } = require('../lib/contact-mail');

module.exports = (_req, res) => {
  res.status(200).json({ ok: true, mail: isConfigured() ? 'configured' : 'missing SMTP_USER/SMTP_PASS' });
};
