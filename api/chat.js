import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message } = req.body || {};
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY missing in Vercel env' });
  }

  let syllabusContext = '';
  try {
    const jsonPath = path.join(process.cwd(), 'public', 'os-unit2-overlay.json');
    syllabusContext = fs.readFileSync(jsonPath, 'utf8');
  } catch {
    syllabusContext = 'OS Unit 2 CPU Scheduling topics.';
  }

  const prompt = [
    'You are SyllabusAI Sync for OS Unit 2.',
    'Answer concisely in Hinglish/English matching the user.',
    'Reference syllabus JSON:',
    syllabusContext,
    `User query: ${message}`
  ].join('\n\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ||
      'No response generated.';

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
