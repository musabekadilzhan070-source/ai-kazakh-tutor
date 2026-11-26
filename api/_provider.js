// Shared AI provider logic for Vercel functions.
// Uses Claude if ANTHROPIC_API_KEY is set, otherwise Google Gemini (free tier) if GEMINI_API_KEY is set.
const provider = () => process.env.ANTHROPIC_API_KEY ? 'claude' : process.env.GEMINI_API_KEY ? 'gemini' : null;
const model = p => p === 'claude' ? (process.env.AI_MODEL || 'claude-sonnet-5-5') : (process.env.GEMINI_MODEL || 'gemini-flash-latest');

async function complete(messages) {
  const p = provider(), m = model(p);
  if (p === 'claude') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: m, max_tokens: 2000, messages })
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Claude API қатесі');
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  if (p === 'gemini') {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: messages.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })),
        generationConfig: { maxOutputTokens: 4000, temperature: 0.3 }
      })
    });
    const j = await r.json();
    if (!r.ok) throw new Error(r.status === 429 ? 'Gemini тегін лимиті уақытша бітті. Біраз күтіп, қайталаңыз.' : ((j.error && j.error.message) || 'Gemini API қатесі'));
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const text = parts.map(x => x.text || '').join('');
    if (!text) throw new Error('AI бос жауап қайтарды. Қайталап көріңіз.');
    return text;
  }
  throw new Error('AI кілті орнатылмаған');
}
module.exports = { provider, model, complete };
