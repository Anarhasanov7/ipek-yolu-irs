// Shared API config for GTDIB — Cloudflare Pages Functions backend (D1 + R2).
export function publicImageUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return '/api/media/' + encodeURIComponent(path);
}

// Format an ISO date for display as DD/MM/YYYY
export function formatDate(iso) {
  if (!iso) return '';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export async function fetchNews(limit = 50) {
  const res = await fetch(`/api/news?limit=${limit}`, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('news API ' + res.status);
  const body = await res.json();
  if (!Array.isArray(body)) throw new Error('news API unexpected shape');
  return body;
}

export async function fetchNewsById(id) {
  const res = await fetch('/api/news/' + encodeURIComponent(id), { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  return res.json();
}