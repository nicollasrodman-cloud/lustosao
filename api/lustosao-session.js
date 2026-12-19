// Same-origin gateway: the real session credential is never returned to browser JavaScript.
const API = 'https://aoohtzocwoqdrdpxemqf.supabase.co/functions/v1/lustosao-admin';
const COOKIE = '__Host-lustosao-session';
const attributes = 'Path=/; Secure; HttpOnly; SameSite=Strict';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'POST' || req.headers.origin !== 'https://' + req.headers.host ||
      req.headers['x-lustosao-admin'] !== '1' || !String(req.headers['content-type']).startsWith('application/json')) {
    return res.status(403).json({error:'Solicitação não autorizada.'});
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if (!body || typeof body.action !== 'string') return res.status(400).json({error:'Solicitação inválida.'});
  const cookie = String(req.headers.cookie || '').split(/;\s*/).find(v => v.startsWith(COOKIE + '='));
  const token = cookie?.slice(COOKIE.length + 1);
  try {
    const response = await fetch(API, {method:'POST',headers:{
      'content-type':'application/json',
      apikey: 'sb_publishable_lyLPUsX8TPMahLH1gabivA_NVIw0pWB',
      ...(token ? {authorization:'Bearer ' + token} : {}),
      'x-forwarded-for': String(req.headers['x-forwarded-for'] || '').split(',')[0]
    },body:JSON.stringify(body)});
    if (body.action === 'login' && response.ok) {
      const result = await response.json();
      res.setHeader('Set-Cookie', COOKIE + '=' + result.token + '; ' + attributes + '; Max-Age=28800');
      return res.status(200).json({token:'cookie',username:result.username});
    }
    if (body.action === 'logout' && (response.ok || response.status === 401)) {
      res.setHeader('Set-Cookie', COOKIE + '=; ' + attributes + '; Max-Age=0');
    }
    res.status(response.status);
    res.setHeader('Content-Type','application/json');
    if (response.headers.get('retry-after')) res.setHeader('Retry-After',response.headers.get('retry-after'));
    if (!response.body) return res.end();
    const { Readable } = await import('node:stream');
    await new Promise((resolve, reject) => {
      const source = Readable.fromWeb(response.body);
      source.on('error', reject); res.on('finish', resolve); res.on('close', resolve); source.pipe(res);
    });
  } catch {
    if (!res.headersSent) res.status(502).json({error:'Servidor indisponível. Tente novamente.'});
    else res.end();
  }
}
