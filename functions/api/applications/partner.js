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
  const org = String(b.org_name || '').trim();
  const contact = String(b.contact_name || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'invalid email' }, 400);
  if (!org || !contact) return json({ ok: false, error: 'missing required fields' }, 400);

  const id = crypto.randomUUID();
  await env.DB
    .prepare(`INSERT INTO partner_applications
              (id, org_name, country, contact_name, email, phone, website, mission, collaboration_interest)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, org.slice(0, 200), str(b.country, 60), contact.slice(0, 200), email.slice(0, 200),
          str(b.phone, 40), str(b.website, 300), str(b.mission, 3000), str(b.collaboration_interest, 200))
    .run();

  await notify(env, 'Yeni tərəfdaş müraciəti / New partner application',
    `Organization: ${org}\nContact: ${contact}\nEmail: ${email}\nCountry: ${str(b.country, 60) || '-'}\n\n${str(b.mission, 1000) || ''}`);

  return json({ ok: true });
}