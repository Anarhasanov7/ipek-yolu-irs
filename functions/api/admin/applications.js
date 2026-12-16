import { json, requireAdmin, unauthorized } from '../../../lib/api.js';

const TABLES = { partner: 'partner_applications', member: 'member_applications' };

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'partner';
  const table = TABLES[type];
  if (!table) return json({ ok: false, error: 'type must be partner or member' }, 400);
  const { results } = await env.DB
    .prepare(`SELECT * FROM ${table} ORDER BY created_at DESC LIMIT 500`)
    .all();
  return json(results);
}