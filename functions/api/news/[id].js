import { json, nowIso } from '../../../lib/api.js';

export async function onRequestGet(context) {
  const id = context.params.id;
  const row = await context.env.DB
    .prepare(`SELECT id, title_az, title_en, body_az, body_en, image_path, image_alt_az, image_alt_en,
                      source_url, external_image_url, kind, published_at, expires_at
              FROM news
              WHERE id = ? AND is_published = 1 AND (expires_at IS NULL OR expires_at > ?)`)
    .bind(id, nowIso())
    .first();
  if (!row) return json({ ok: false, error: 'not found' }, 404);
  return json(row);
}