export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { action, youtubeUrl, text, targetLang, clientKey } = req.body || {};
  const key = clientKey || process.env.VEO_KEY || process.env.GEMINI_KEY;

  async function gemini(prompt) {
    if (!key) throw new Error('حط المفتاح الفوق واضغط اربط');
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d?.error?.message || JSON.stringify(d));
    return d?.candidates?.[0]?.content?.parts?.[0]?.text || 'الجواب فارغ';
  }

  try {
    if (action === 'youtube') {
      const id = (youtubeUrl || '').match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];
      if (!id) return res.status(400).json({ error: 'رابط غالط' });
      return res.status(200).json({ success: true, videoId: id, transcript: '✅ الرابط صحيح، لصق النص لتحت' });
    }
    if (action === 'translate') {
      if (!text || text.length < 10) return res.status(400).json({ error: 'لصق النص أولا' });
      const out = await gemini(`ترجم إلى ${targetLang || 'English'} بنفس أسلوب الراوي:\n\n${text}`);
      return res.status(200).json({ success: true, translated: out });
    }
    if (action === 'titles') {
      const out = await gemini(`اعطيني 5 عناوين يوتيوب قوية باللغة ${targetLang || 'English'} على:\n${text}`);
      return res.status(200).json({ success: true, titles: out });
    }
    if (action === 'thumbnail') {
      const p = encodeURIComponent((text || 'youtube thumbnail') + ', youtube thumbnail, bold, attractive');
      return res.status(200).json({ success: true, imageUrl: `https://image.pollinations.ai/prompt/${p}?width=1280&height=720&nologo=true` });
    }
    return res.status(400).json({ error: 'action غالط' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
