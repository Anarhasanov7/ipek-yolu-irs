const MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon',
  pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain; charset=utf-8',
};

export async function onRequestGet(context) {
  const key = decodeURIComponent(context.params.key || '');
  if (!key || key.includes('..') || key.includes('/')) return new Response('Not found', { status: 404 });
  const obj = await context.env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const ext = key.split('.').pop().toLowerCase();
  const headers = new Headers();
  headers.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || MIME[ext] || 'application/octet-stream');
  // no-store: keys are deletable, so an immutable edge cache would serve deleted images.
  headers.set('Cache-Control', 'no-store');
  if (obj.httpEtag) headers.set('ETag', obj.httpEtag);
  return new Response(obj.body, { headers });
}