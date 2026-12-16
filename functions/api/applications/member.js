import { json, str, notify } from '../../../lib/api.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let b;
  try {
    b = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid json' }, 400);
  }
  const email = String(b.email || '').trim().toLowerCase();
  const name = String(b.full_name || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'invalid email' }, 400);
  if (!name) return json({ ok: false, error: 'missing required fields' }, 400);

  const birthYear = parseInt(b.birth_year, 10);
  const id = crypto.randomUUID();
  await env.DB
    .prepare(`INSERT INTO member_applications
              (id, full_name, email, phone, city, birth_year, areas_of_interest, motivation)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, name.slice(0, 200), email.slice(0, 200), str(b.phone, 40), str(b.city, 100),
          Number.isFinite(birthYear) && birthYear >= 1900 && birthYear <= 2100 ? birthYear : null,
          str(b.areas_of_interest, 500), str(b.motivation, 3000))
    .run();

  await notify(env, 'Yeni üzv müraciəti / New member application',
    `Name: ${name}\nEmail: ${email}\nCity: ${str(b.city, 100) || '-'}\n\n${str(b.motivation, 1000) || ''}`);

  return json({ ok: true });
}