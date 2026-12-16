// Shared helpers for gtdib.org Pages Functions (D1 + R2 backend, 2026-12-16).

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// HTTP Basic auth: username must be "admin", password must match the ADMIN_PASSWORD secret.
export async function requireAdmin(request, env) {
  const hdr = request.headers.get('Authorization') || '';
  if (!hdr.startsWith('Basic ')) return false;
  if (!env.ADMIN_PASSWORD) return false;
  let decoded;
  try {
    decoded = atob(hdr.slice(6));
  } catch {
    return false;
  }
  const idx = decoded.indexOf(':');
  if (idx < 0) return false;
  const user = decoded.slice(0, idx);
  const pass = decoded.slice(idx + 1);
  if (user !== 'admin') return false;
  const [hp, hs] = await Promise.all([sha256Hex(pass), sha256Hex(env.ADMIN_PASSWORD)]);
  return timingSafeEqual(hp, hs);
}

export const unauthorized = () =>
  json({ ok: false, error: 'unauthorized' }, 401, { 'WWW-Authenticate': 'Basic realm="gtdib-admin"' });

export function nowIso() {
  return new Date().toISOString();
}

export function str(v, max) {
  if (v === null || v === undefined) return null;
  const s = String(v).slice(0, max);
  return s === '' ? null : s;
}

// Best-effort notification email via Resend. Silently skips when no key is configured.
export async function notify(env, subject, text) {
  if (!env.RESEND_API_KEY_GTDIB) return { skipped: true };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY_GTDIB,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'noreply@gtdib.org',
        to: 'info@gtdib.org',
        subject,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    return { ok: r.ok, status: r.status };
  } catch {
    return { skipped: true };
  }
}