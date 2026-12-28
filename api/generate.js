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

  function getId(url) {
    return (url || '').match(/(?:v=|\/|youtu\.be\/)([0-9A-Za-z_-]{11})/)?.[1];
  }

  try {
    if (action === 'youtube') {
      const id = getId(youtubeUrl);
      if (!id) return res.status(400).json({ error: 'رابط يوتيوب غالط' });
      return res.status(200).json({ success: true, videoId: id, transcript: '✅ الرابط صحيح' });
    }

    if (action === 'transcript') {
      const id = getId(youtubeUrl);
      if (!id) return res.status(400).json({ error: 'رابط يوتيوب غالط' });

      try {
        const r1 = await fetch(`https://youtube-transcript.ai/transcript/${id}.txt`);
        if (r1.ok) {
          const t1 = await r1.text();
          const clean1 = t1.replace(/\s+/g, ' ').trim();
          if (clean1.length > 20) return res.status(200).json({ success: true, transcript: clean1 });
        }
      } catch(e) {}

      try {
        const url = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
        const r2 = await fetch(`https://youtubetextconverter.com/api/public/v1/transcript?url=${url}&format=txt`);
        if (r2.ok) {
          const t2 = await r2.text();
          const clean2 = t2.replace(/\s+/g, ' ').trim();
          if (clean2.length > 20) return res.status(200).json({ success: true, transcript: clean2 });
        }
      } catch(e) {}

      return res.status(400).json({ error: 'هاد الفيديو ما فيهش ترجمة جاهزة، جرب فيديو آخر ولا لصق النص يدوياً' });
    }

    if (action === 'translate') {
      if (!text || text.length < 10) return res.status(400).json({ error: 'لصق النص أولا' });
      const out = await gemini(`ترجم إلى ${targetLang || 'English'} بنفس أسلوب الراوي، ترجمة دقيقة جدا:\n\n${text}`);
      return res.status(200).json({ success: true, translated: out });
    }

    if (action === 'titles') {
      if (!text || text.length < 10) return res.status(400).json({ error: 'لصق النص أولا' });
      const out = await gemini(`اعطيني 5 عناوين يوتيوب قوية تجلب المشاهدات، قصيرة ومشوقة، باللغة ${targetLang || 'English'}، على هذا المحتوى:\n\n${text}\n\nرجعهم مرقمين 1. 2. 3. 4. 5.`);
      return res.status(200).json({ success: true, titles: out });
    }

    if (action === 'thumbnail') {
      const p = encodeURIComponent((text || 'youtube thumbnail') + ', youtube thumbnail, bold, attractive, high contrast, cinematic');
      return res.status(200).json({ success: true, imageUrl: `https://image.pollinations.ai/prompt/${p}?width=1280&height=720&nologo=true` });
    }

    return res.status(400).json({ error: 'action غالط' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
