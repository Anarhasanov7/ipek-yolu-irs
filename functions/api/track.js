import { json } from '../../lib/api.js';

function parseDevice(ua) {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
  if (/Mobile|Android|iPhone|iPod|BlackBerry|Opera Mini|IEMobile|Windows Phone/i.test(ua)) return 'mobile';
  return 'desktop';
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid json' }, 400);
  }
  const path = String(body.path || '/').slice(0, 500);
  const ua = request.headers.get('User-Agent') || '';
  if (/bot|crawler|spider|googlebot|bingbot|facebookexternalhit|preview/i.test(ua)) {
    return json({ ok: true, skipped: 'bot' });
  }
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const dateStr = new Date().toISOString().slice(0, 10);
  let visitorHash = null;
  if (ip) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + ':' + dateStr));
      visitorHash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    } catch {}
  }
  await env.DB
    .prepare('INSERT INTO page_views (path, country, referrer, device, visitor_hash) VALUES (?, ?, ?, ?, ?)')
    .bind(path, (request.cf && request.cf.country) || null, null, parseDevice(ua), visitorHash)
    .run();
  return json({ ok: true });
}