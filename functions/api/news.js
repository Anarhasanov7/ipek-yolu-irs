import { json, nowIso } from '../../lib/api.js';

const PUBLIC_COLS = 'id, title_az, title_en, body_az, body_en, image_path, image_alt_az, image_alt_en, source_url, external_image_url, kind, published_at, expires_at';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '20', 10) || 20, 1), 100);
  const { results } = await context.env.DB
    .prepare(`SELECT ${PUBLIC_COLS} FROM news
              WHERE is_published = 1 AND (expires_at IS NULL OR expires_at > ?)
              ORDER BY published_at DESC, created_at DESC
              LIMIT ?`)
    .bind(nowIso(), limit)
    .all();
  return json(results, 200, { 'Cache-Control': 'public, max-age=60' });
}