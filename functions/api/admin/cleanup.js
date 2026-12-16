import { json, requireAdmin, unauthorized, nowIso } from '../../../lib/api.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();

  const expired = await env.DB
    .prepare('DELETE FROM news WHERE expires_at IS NOT NULL AND expires_at <= ?')
    .bind(nowIso())
    .run();

  const cutoff = new Date(Date.now() - 90 * 86400 * 1000).toISOString();
  const views = await env.DB
    .prepare('DELETE FROM page_views WHERE created_at < ?')
    .bind(cutoff)
    .run();

  return json({
    ok: true,
    deleted_news: expired.meta.changes,
    deleted_views: views.meta.changes,
  });
}