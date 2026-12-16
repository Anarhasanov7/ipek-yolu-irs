import { json, requireAdmin, unauthorized, nowIso, str } from '../../../lib/api.js';

const ADMIN_COLS = `id, title_az, title_en, body_az, body_en, image_path, image_alt_az, image_alt_en,
  kind, source_url, external_image_url, is_published, published_at, created_at, updated_at, expires_at, created_by`;

export async function onRequest(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const url = new URL(request.url);

  if (request.method === 'GET') {
    const { results } = await env.DB
      .prepare(`SELECT ${ADMIN_COLS} FROM news ORDER BY created_at DESC, published_at DESC LIMIT 500`)
      .all();
    return json(results);
  }

  if (request.method === 'POST') {
    let b;
    try {
      b = await request.json();
    } catch {
      return json({ ok: false, error: 'invalid json' }, 400);
    }
    const titleAz = String(b.title_az || '').trim();
    const titleEn = String(b.title_en || titleAz).trim();
    const bodyAz = String(b.body_az || '').trim();
    const bodyEn = String(b.body_en || bodyAz).trim();
    if (!titleAz || !bodyAz) return json({ ok: false, error: 'title_az and body_az are required' }, 400);

    const id = crypto.randomUUID();
    const isPublished = b.is_published ? 1 : 0;
    const publishedAt = str(b.published_at, 40) || (isPublished ? nowIso() : null);
    await env.DB
      .prepare(`INSERT INTO news
                (id, title_az, title_en, body_az, body_en, image_path, image_alt_az, image_alt_en,
                 kind, source_url, external_image_url, is_published, published_at, expires_at, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, titleAz.slice(0, 500), titleEn.slice(0, 500), bodyAz.slice(0, 60000), bodyEn.slice(0, 60000),
            str(b.image_path, 500), str(b.image_alt_az, 500), str(b.image_alt_en, 500),
            str(b.kind, 20) || 'news', str(b.source_url, 1000), str(b.external_image_url, 1000),
            isPublished, publishedAt, str(b.expires_at, 40), str(b.created_by, 100))
      .run();
    return json({ ok: true, id });
  }

  if (request.method === 'DELETE' && url.searchParams.get('all') === '1') {
    const r = await env.DB.prepare('DELETE FROM news').run();
    return json({ ok: true, deleted: r.meta.changes });
  }

  return json({ ok: false, error: 'method not allowed' }, 405);
}