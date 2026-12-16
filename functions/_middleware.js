// Cloudflare Pages Function middleware — anonymous page view tracking into D1.
// Privacy-friendly: no cookies, no PII, IP hashed daily (can't track across days).

const STATIC_EXTS = /\.(css|js|jpg|jpeg|png|gif|svg|ico|webp|woff|woff2|ttf|eot|otf|txt|xml|map|webmanifest|pdf|zip|mp4|webm|avif)$/i;
const BOT_UA = /bot|crawler|spider|googlebot|bingbot|yandexbot|facebookexternalhit|twitterbot|linkedinbot|telegrambot|whatsapp|preview/i;

function parseDevice(ua) {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
  if (/Mobile|Android|iPhone|iPod|BlackBerry|Opera Mini|IEMobile|Windows Phone/i.test(ua)) return 'mobile';
  return 'desktop';
}

function normalizePath(pathname) {
  let p = pathname.replace(/\.html$/, '').replace(/\/$/, '');
  if (p === '') p = '/';
  return p;
}

function normalizeReferrer(referrer) {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    const host = url.hostname;
    if (host === 'gtdib.org' || host.endsWith('.gtdib.org') ||
        host === 'gtdib-site.pages.dev' || host.endsWith('.gtdib-site.pages.dev')) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

async function trackPageView(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (STATIC_EXTS.test(pathname)) return 'skip-static';
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/')) return 'skip-admin';

  const ua = request.headers.get('User-Agent') || '';
  if (BOT_UA.test(ua)) return 'skip-bot';

  const accept = request.headers.get('Accept') || '';
  if (!accept.includes('text/html') && pathname.includes('.')) return 'skip-nonhtml';

  const path = normalizePath(pathname);
  const country = (request.cf && request.cf.country) ? request.cf.country : null;
  const referrer = normalizeReferrer(request.headers.get('Referer'));
  const device = parseDevice(ua);
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const dateStr = new Date().toISOString().slice(0, 10);

  let visitorHash = null;
  if (ip) {
    try {
      const data = new TextEncoder().encode(ip + ':' + dateStr);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      visitorHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    } catch {}
  }

  const insert = env.DB
    .prepare('INSERT INTO page_views (path, country, referrer, device, visitor_hash) VALUES (?, ?, ?, ?, ?)')
    .bind(path, country, referrer, device, visitorHash)
    .run();

  // Race against a 2s timeout so tracking never blocks the page for too long
  const timeout = new Promise(resolve => setTimeout(() => resolve('timeout'), 2000));
  const result = await Promise.race([insert.then(() => 'ok'), timeout]);
  return 'insert-' + result;
}

export async function onRequest(context) {
  try {
    await trackPageView(context.request, context.env);
  } catch {}

  return context.next();
}