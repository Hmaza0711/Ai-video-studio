export default async function handler(req,res){
  if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
  const {action, youtubeUrl, text, targetLang, titleHint} = req.body;
  const key = process.env.VEO_KEY;

  async function gemini(prompt){
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({contents:[{parts:[{text:prompt}]}]})
    });
    const d = await r.json();
    return d?.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(d);
  }

  if(action==='youtube'){
  let id = youtubeUrl.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/)?.[1];
  if(!id) return res.status(400).json({error:'رابط غالط'});
  try{
    const headers = {'User-Agent':'Mozilla/5.0'};
    const listRes = await fetch(`https://www.youtube.com/api/timedtext?v=${id}&type=list`, {headers});
    const listXml = await listRes.text();
    let lang = 'ar';
    if(listXml.includes('lang_code="en"')) lang='en';
    if(listXml.includes('lang_code="ar"')) lang='ar';
    const trackRes = await fetch(`https://www.youtube.com/api/timedtext?v=${id}&lang=${lang}&fmt=json3`, {headers});
    const trackData = await trackRes.json();
    let transcript = '';
    if(trackData && trackData.events){
      transcript = trackData.events.map(e=> e.segs ? e.segs.map(s=>s.utf8).join('') : '').join(' ').replace(/\s+/g,' ').slice(0,3000);
    }
    if(!transcript || transcript.length<20){
      const xmlRes = await fetch(`https://www.youtube.com/api/timedtext?v=${id}&lang=${lang}`, {headers});
      const xml = await xmlRes.text();
      transcript = xml.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,3000);
    }
    if(!transcript || transcript.length<20) transcript = 'لم نجد نص لهذا الفيديو، جرب فيديو آخر فيه ترجمة، أو لصق النص بيدك فالخانة لتحت';
    return res.status(200).json({success:true, videoId:id, transcript, lang});
  }catch(e){ return res.status(500).json({error:e.message}); }
}

  if(action==='translate'){
    if(!key) return res.status(200).json({demo:true, translated:'حط VEO_KEY فـ Vercel باش تخدم الترجمة'});
    const out = await gemini(`ترجم النص التالي إلى ${targetLang} ترجمة دقيقة جدا، بنفس أسلوب ونبرة الراوي الأصلي، لا تضف ولا تنقص، حافظ على المعنى والأسلوب:\n\n${text}`);
    return res.status(200).json({success:true, translated:out});
  }

  if(action==='titles'){
    if(!key) return res.status(200).json({demo:true, titles:'حط VEO_KEY فـ Vercel'});
    const out = await gemini(`اعطيني 5 عناوين يوتيوب قوية تجلب المشاهدات، قصيرة ومشوقة، باللغة ${targetLang}، على هذا المحتوى:\n\n${text}\n\nرجعهم مرقمين 1. 2. 3. 4. 5.`);
    return res.status(200).json({success:true, titles:out});
  }

  if(action==='thumbnail'){
    const prompt = encodeURIComponent(text + ', youtube thumbnail, ultra attractive, bold text, high contrast, cinematic');
    return res.status(200).json({success:true, imageUrl:`https://image.pollinations.ai/prompt/${prompt}?width=1280&height=720&nologo=true`});
  }

  return res.status(400).json({error:'action غالط'});
}
