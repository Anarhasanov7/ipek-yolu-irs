import { json, requireAdmin, unauthorized } from '../../../../lib/api.js';

export async function onRequestDelete(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const key = decodeURIComponent(context.params.key || '');
  if (!key || key.includes('..')) return json({ ok: false, error: 'bad key' }, 400);
  await env.MEDIA.delete(key);
  return json({ ok: true });
}