// Vercel serverless function: keeps your Claude API key secret on the server.
// Vercel → Project → Settings → Environment Variables:
//   ANTHROPIC_API_KEY       (required)
//   ANTHROPIC_WORKSPACE_ID  (only if the API asks for a workspace id)
const SB_URL = 'https://aciiccbuncqvrjsfhuzk.supabase.co';
const SB_KEY = 'sb_publishable_k33QyDNwE6OkFXVQMw2B1Q_XfRDn9oh'; // public key

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  // Only signed-in users; free users get 5 questions.
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'login required' });
  const q = await fetch(SB_URL + '/rest/v1/rpc/use_question', {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: auth, 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (q.status === 401 || q.status === 403) return res.status(401).json({ error: 'login required' });
  if (!q.ok) return res.status(500).json({ error: 'account check failed' });
  if ((await q.json()) !== true) return res.status(402).json({ error: 'no free questions left' });
  const { messages, webSearch } = req.body || {};
  if (!Array.isArray(messages) || !messages.length || messages.length > 30)
    return res.status(400).json({ error: 'bad request' });
  const clean = messages
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));

  const body = { model: 'claude-sonnet-5-5', max_tokens: 2000, messages: clean };
  if (webSearch) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }];

  const key = (process.env.ANTHROPIC_API_KEY || '').trim();
  const headers = {
    'content-type': 'application/json',
    'authorization': 'Bearer ' + key,
    'anthropic-version': '2023-06-01',
  };
  const ws = (process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
  if (ws) headers['anthropic-workspace-id'] = ws;

  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
  if (r.status === 429) return res.status(429).json({ error: 'busy' });
  if (!r.ok) {
    const t = await r.text();
    console.error('Claude API error', r.status, t);
    let msg = 'ai error';
    try { msg = JSON.parse(t).error.message; } catch {}
    return res.status(500).json({ error: msg });
  }
  const data = await r.json();
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  res.status(200).json({ text });
}
