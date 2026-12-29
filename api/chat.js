export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { message, history = [] } = req.body || {};
  if (!message) return res.status(400).json({ error: 'Message required' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing' });

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents })
    }
  );
  const d = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: d.error?.message || 'API error' });
  const reply = d.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || 'No reply';
  return res.status(200).json({ reply });
}