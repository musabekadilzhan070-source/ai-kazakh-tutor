// Vercel function: forwards AI requests to the Claude API. The key stays on the server.
module.exports = async (req, res) => {
  const KEY = process.env.ANTHROPIC_API_KEY, MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';
  if (req.method !== 'POST') return res.status(405).json({ error: 'Тек POST' });
  if (!KEY) return res.status(503).json({ error: 'ANTHROPIC_API_KEY орнатылмаған' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Қате сұраныс' }); } }
  const input = body && body.input;
  if (JSON.stringify(input || '').length > 64000) return res.status(413).json({ error: 'Мәтін тым ұзын' });
  const messages = typeof input === 'string' ? [{ role: 'user', content: input }]
    : Array.isArray(input) ? input.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-12) : null;
  if (!messages || !messages.length) return res.status(400).json({ error: 'Мәтін жоқ' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages })
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: (j.error && j.error.message) || 'Claude API қатесі' });
    res.status(200).json({ text: (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('') });
  } catch (e) { res.status(502).json({ error: 'Claude API-ға қосылу мүмкін болмады' }); }
};
