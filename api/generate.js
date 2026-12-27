export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  const { prompt, engine } = req.body;
  const veoKey = process.env.VEO_KEY;
  const elevenKey = process.env.ELEVEN_KEY;
  
  if (!veoKey) {
    return res.status(200).json({ success:true, demo:true, message:'حط VEO_KEY فـ Vercel', videoUrl:null });
  }
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/veo-3.1-fast-generate-preview:predictLongRunning?key=${veoKey}`, {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ instances:[{prompt}], parameters:{aspectRatio:'16:9'} })
    });
    const data = await r.json();
    return res.status(200).json(data);
  } catch(e) {
    return res.status(500).json({error:e.message});
  }
}
