import { json, requireAdmin, unauthorized, nowIso, str } from '../../../../lib/api.js';

const UPDATABLE = ['title_az', 'title_en', 'body_az', 'body_en', 'image_path', 'image_alt_az',
  'image_alt_en', 'external_image_url', 'source_url', 'is_published', 'published_at', 'expires_at'];

export async function onRequest(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const id = context.params.id;

  if (request.method === 'GET') {
    const row = await env.DB.prepare('SELECT * FROM news WHERE id = ?').bind(id).first();
    if (!row) return json({ ok: false, error: 'not found' }, 404);
    return json(row);
  }

  if (request.method === 'PUT') {
    let b;
    try {
      b = await request.json();
    } catch {
      return json({ ok: false, error: 'invalid json' }, 400);
    }
    const sets = [];
    const vals = [];
    for (const col of UPDATABLE) {
      if (col in b) {
        if (col === 'is_published') {
          sets.push('is_published = ?');
          vals.push(b[col] ? 1 : 0);
        } else if (col === 'published_at' || col === 'expires_at') {
          sets.push(`${col} = ?`);
          vals.push(str(b[col], 40));
        } else {
          sets.push(`${col} = ?`);
          vals.push(str(b[col], col.startsWith('body') ? 60000 : 1000));
        }
      }
    }
    if (!sets.length) return json({ ok: false, error: 'nothing to update' }, 400);
    sets.push("updated_at = ?");
    vals.push(nowIso());
    vals.push(id);
    const r = await env.DB
      .prepare(`UPDATE news SET ${sets.join(', ')} WHERE id = ?`)
      .bind(...vals)
      .run();
    if (!r.meta.changes) return json({ ok: false, error: 'not found' }, 404);
    return json({ ok: true });
  }

  if (request.method === 'DELETE') {
    const r = await env.DB.prepare('DELETE FROM news WHERE id = ?').bind(id).run();
    if (!r.meta.changes) return json({ ok: false, error: 'not found' }, 404);
    return json({ ok: true });
  }

  return json({ ok: false, error: 'method not allowed' }, 405);
}