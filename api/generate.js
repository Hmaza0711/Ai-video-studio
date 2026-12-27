export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, youtubeUrl, text, targetLang, clientKey } = req.body || {};
  const key = clientKey || process.env.VEO_KEY || process.env.GEMINI_KEY;

  async function callGemini(prompt) {
    if (!key) throw new Error('مفتاح Google غير موجود، حط المفتاح فالتطبيق الفوق واضغط اربط');
    const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];
    let lastError = '';
    for (const model of models) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const d = await r.json();
        if (!r.ok) { lastError = d?.error?.message || JSON.stringify(d); continue; }
        const out = d?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (out) return out;
        lastError = JSON.stringify(d);
      } catch (e) { lastError = e.message; }
    }
    throw new Error(lastError || 'فشل الاتصال بـ Gemini');
  }

  try {
    if (action === 'youtube') {
      const id = (youtubeUrl || '').match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];
      if (!id) return res.status(400).json({ error: 'رابط يوتيوب غالط' });
      return res.status(200).json({ success: true, videoId: id, transcript: '✅ الرابط صحيح، لصق النص ديال الفيديو فالخانة لتحت' });
    }

    if (action === 'translate') {
      if (!text || text.length < 10) return res.status(400).json({ error: 'لصق النص أولا فالخانة' });
      const out = await callGemini(`ترجم النص التالي إلى ${targetLang || 'English'} ترجمة دقيقة جدا، بنفس أسلوب ونبرة الراوي الأصلي، لا تضف ولا تنقص، حافظ على المعنى والأسلوب:\n\n${text}`);
      return res.status(200).json({ success: true, translated: out });
    }

    if (action === 'titles') {
      const out = await callGemini(`اعطيني 5 عناوين يوتيوب قوية تجلب المشاهدات، قصيرة ومشوقة، باللغة ${targetLang || 'English'}، على هذا المحتوى:\n\n${text}\n\nرجعهم مرقمين 1. 2. 3. 4. 5.`);
      return res.status(200).json({ success: true, titles: out });
    }

    if (action === 'thumbnail') {
      const prompt = encodeURIComponent((text || 'youtube thumbnail') + ', youtube thumbnail, ultra attractive, bold, high contrast, cinematic, 1280x720');
      return res.status(200).json({ success: true, imageUrl: `https://image.pollinations.ai/prompt/${prompt}?width=1280&height=720&nologo=true` });
    }

    return res.status(400).json({ error: 'action غالط' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
