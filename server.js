// AI Kazakh Tutor — local server (no dependencies, Node 18+).
// Serves index.html and proxies AI requests (Claude or Gemini) so API keys never reach the browser.
// Run: GEMINI_API_KEY=... node server.js   (or ANTHROPIC_API_KEY=...)  → http://localhost:3000
const http = require('http'), fs = require('fs'), path = require('path');
const { provider, model, complete } = require('./api/_provider');
const PORT = process.env.PORT || 3000, page = path.join(__dirname, 'index.html');
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/index.html'))) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return fs.createReadStream(page).pipe(res);
  }
  const p = provider();
  if (req.url === '/api/health') return send(res, p ? 200 : 503, { ok: !!p, provider: p, model: p ? model(p) : null });
  if (req.method === 'POST' && req.url === '/api/ai') {
    if (!p) return send(res, 503, { error: 'AI кілті орнатылмаған' });
    let body = ''; for await (const c of req) { body += c; if (body.length > 64000) return send(res, 413, { error: 'Мәтін тым ұзын' }); }
    let input; try { input = JSON.parse(body).input; } catch { return send(res, 400, { error: 'Қате сұраныс' }); }
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }]
      : Array.isArray(input) ? input.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-12) : null;
    if (!messages || !messages.length) return send(res, 400, { error: 'Мәтін жоқ' });
    try { return send(res, 200, { text: await complete(messages) }); }
    catch (e) { return send(res, 502, { error: e.message || 'AI қызметіне қосылу мүмкін болмады' }); }
  }
  send(res, 404, { error: 'Табылмады' });
}).listen(PORT, () => console.log(`AI Kazakh Tutor: http://localhost:${PORT}` + (provider() ? ` (AI: ${provider()})` : '  (AI кілті жоқ: AI өшірулі)')));
