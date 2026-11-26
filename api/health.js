// Vercel function: tells the page whether an AI key is configured and which provider is used.
const { provider, model } = require('./_provider');
module.exports = (req, res) => {
  const p = provider();
  res.status(p ? 200 : 503).json({ ok: !!p, provider: p, model: p ? model(p) : null });
};
