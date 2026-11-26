// Vercel function: forwards AI requests to Claude or Gemini. API keys stay on the server.
const { provider, complete } = require('./_provider');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Тек POST' });
  if (!provider()) return res.status(503).json({ error: 'AI кілті орнатылмаған' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Қате сұраныс' }); } }
  const input = body && body.input;
  if (JSON.stringify(input || '').length > 64000) return res.status(413).json({ error: 'Мәтін тым ұзын' });
  const messages = typeof input === 'string' ? [{ role: 'user', content: input }]
    : Array.isArray(input) ? input.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-12) : null;
  if (!messages || !messages.length) return res.status(400).json({ error: 'Мәтін жоқ' });
  try { res.status(200).json({ text: await complete(messages) }); }
  catch (e) { res.status(502).json({ error: e.message || 'AI қызметіне қосылу мүмкін болмады' }); }
};
