export async function onRequestGet() {
  return new Response('API-HEALTH-OK', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}