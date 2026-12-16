import { json, requireAdmin, unauthorized } from '../../../../lib/api.js';

const MAX_BYTES = 10 * 1024 * 1024;

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: 'expected multipart form' }, 400);
  }
  const file = form.get('file');
  if (!file || typeof file === 'string') return json({ ok: false, error: 'file field missing' }, 400);

  const buf = await file.arrayBuffer();
  if (!buf.byteLength) return json({ ok: false, error: 'empty file' }, 400);
  if (buf.byteLength > MAX_BYTES) return json({ ok: false, error: 'file exceeds 10MB' }, 413);

  const name = String(file.name || 'upload');
  const ext = (name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  // Single-segment key: served by /api/media/<key> (Pages Functions dynamic param).
  const key = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await env.MEDIA.put(key, buf, {
    httpMetadata: { contentType: file.type || 'application/octet-stream' },
  });
  return json({ ok: true, path: key, size: buf.byteLength });
}