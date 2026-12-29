export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing' });

    const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
    const contents = [
      ...safeHistory.map((m) => ({
        role: m?.role === 'model' ? 'model' : 'user',
        parts: [{ text: String(m?.text || '') }]
      })),
      { role: 'user', parts: [{ text: message }] }
    ];

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: 'Answer any topic directly and cleanly like Gemini. Never lock to OS Unit 2.' }]
          },
          contents
        })
      }
    );

    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      return res.status(r.status).json({ error: d?.error?.message || `Gemini HTTP ${r.status}` });
    }

    const reply = d?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || 'No reply';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Server error' });
  }
}