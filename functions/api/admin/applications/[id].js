import { json, requireAdmin, unauthorized, str } from '../../../../lib/api.js';

const TABLES = { partner: 'partner_applications', member: 'member_applications' };
const STATUSES = ['new', 'reviewed', 'accepted', 'rejected'];

export async function onRequest(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'partner';
  const table = TABLES[type];
  if (!table) return json({ ok: false, error: 'type must be partner or member' }, 400);
  const id = context.params.id;

  if (request.method === 'PUT') {
    let b;
    try {
      b = await request.json();
    } catch {
      return json({ ok: false, error: 'invalid json' }, 400);
    }
    const status = str(b.status, 20);
    if (!STATUSES.includes(status)) return json({ ok: false, error: 'invalid status' }, 400);
    const r = await env.DB.prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).bind(status, id).run();
    if (!r.meta.changes) return json({ ok: false, error: 'not found' }, 404);
    return json({ ok: true });
  }

  if (request.method === 'DELETE') {
    const r = await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
    if (!r.meta.changes) return json({ ok: false, error: 'not found' }, 404);
    return json({ ok: true });
  }

  return json({ ok: false, error: 'method not allowed' }, 405);
}