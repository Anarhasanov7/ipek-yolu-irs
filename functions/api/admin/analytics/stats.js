import { json, requireAdmin, unauthorized } from '../../../../lib/api.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!(await requireAdmin(request, env))) return unauthorized();
  const url = new URL(request.url);
  const days = Math.min(Math.max(parseInt(url.searchParams.get('p_days') || '30', 10) || 30, 1), 90);
  const since = new Date(Date.now() - days * 86400 * 1000).toISOString();
  const todayStart = new Date().toISOString().slice(0, 10);

  const db = env.DB;
  const [today, period, topPages, topCountries, topReferrers, devices, daily, recent] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS unique_visitors
                FROM page_views WHERE created_at >= ?`).bind(todayStart).first(),
    db.prepare(`SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS unique_visitors
                FROM page_views WHERE created_at >= ?`).bind(since).first(),
    db.prepare(`SELECT path, COUNT(*) AS views FROM page_views WHERE created_at >= ?
                GROUP BY path ORDER BY views DESC LIMIT 10`).bind(since).all(),
    db.prepare(`SELECT country, COUNT(*) AS views FROM page_views
                WHERE created_at >= ? AND country IS NOT NULL
                GROUP BY country ORDER BY views DESC LIMIT 10`).bind(since).all(),
    db.prepare(`SELECT referrer, COUNT(*) AS views FROM page_views
                WHERE created_at >= ? AND referrer IS NOT NULL
                GROUP BY referrer ORDER BY views DESC LIMIT 10`).bind(since).all(),
    db.prepare(`SELECT device, COUNT(*) AS views FROM page_views WHERE created_at >= ?
                GROUP BY device ORDER BY views DESC`).bind(since).all(),
    db.prepare(`SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS views,
                       COUNT(DISTINCT visitor_hash) AS unique_visitors
                FROM page_views WHERE created_at >= ?
                GROUP BY day ORDER BY day`).bind(since).all(),
    db.prepare(`SELECT path, country, referrer, device, visitor_hash, created_at
                FROM page_views ORDER BY created_at DESC, id DESC LIMIT 20`).all(),
  ]);

  return json({
    days,
    today: { views: today.views, unique: today.unique_visitors },
    period: { views: period.views, unique: period.unique_visitors },
    top_pages: topPages.results,
    top_countries: topCountries.results,
    top_referrers: topReferrers.results,
    devices: devices.results,
    daily: daily.results,
    recent: recent.results,
  });
}