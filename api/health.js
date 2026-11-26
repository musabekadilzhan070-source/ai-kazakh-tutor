// Vercel function: tells the page whether the Claude API key is configured.
module.exports = (req, res) => {
  const ok = !!process.env.ANTHROPIC_API_KEY;
  res.status(ok ? 200 : 503).json({ ok, model: process.env.AI_MODEL || 'claude-sonnet-5-5' });
};
