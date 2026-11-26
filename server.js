// AI Kazakh Tutor — minimal backend (no dependencies, Node 18+).
// Serves index.html and proxies AI requests to the Claude API so the key never reaches the browser.
// Run: ANTHROPIC_API_KEY=sk-ant-... node server.js   → http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path');
const KEY = process.env.ANTHROPIC_API_KEY, MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5', PORT = process.env.PORT || 3000;
const page = path.join(__dirname, 'index.html');
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/index.html'))) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return fs.createReadStream(page).pipe(res);
  }
  if (req.url === '/api/health') return send(res, KEY ? 200 : 503, { ok: !!KEY, model: MODEL });
  if (req.method === 'POST' && req.url === '/api/ai') {
    if (!KEY) return send(res, 503, { error: 'ANTHROPIC_API_KEY орнатылмаған' });
    let body = ''; for await (const c of req) { body += c; if (body.length > 64000) return send(res, 413, { error: 'Мәтін тым ұзын' }); }
    let input; try { input = JSON.parse(body).input; } catch { return send(res, 400, { error: 'Қате сұраныс' }); }
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }]
      : Array.isArray(input) ? input.filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-12) : null;
    if (!messages || !messages.length) return send(res, 400, { error: 'Мәтін жоқ' });
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages })
      });
      const j = await r.json();
      if (!r.ok) return send(res, 502, { error: (j.error && j.error.message) || 'Claude API қатесі' });
      return send(res, 200, { text: (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('') });
    } catch (e) { return send(res, 502, { error: 'Claude API-ға қосылу мүмкін болмады' }); }
  }
  send(res, 404, { error: 'Табылмады' });
}).listen(PORT, () => console.log(`AI Kazakh Tutor: http://localhost:${PORT}` + (KEY ? '' : '  (ANTHROPIC_API_KEY жоқ: AI өшірулі)')));
