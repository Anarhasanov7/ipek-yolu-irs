// Generates sitemap-news.xml from the public news API.
// Run after auto-news publishes a new article.

const SITE_BASE_URL = (process.env.SITE_BASE_URL || 'https://gtdib.org').replace(/\/$/, '');

async function main() {
  const newsResp = await fetch(`${SITE_BASE_URL}/api/news?limit=50`, {
    headers: { Accept: 'application/json' },
  });
  if (!newsResp.ok) {
    console.error('Failed to fetch news: HTTP', newsResp.status);
    process.exit(1);
  }
  const articles = await newsResp.json();
  if (!Array.isArray(articles)) {
    console.error('Failed to fetch news: unexpected shape');
    process.exit(1);
  }

  // Generate sitemap XML
  const urls = [];
  for (const a of articles) {
    const lastmod = new Date(a.published_at || a.created_at).toISOString().split('T')[0];
    urls.push(`  <url>
    <loc>${SITE_BASE_URL}/article.html?id=${a.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`);
    urls.push(`  <url>
    <loc>${SITE_BASE_URL}/en/article.html?id=${a.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

  const fs = await import('fs');
  fs.writeFileSync('sitemap-news.xml', xml);
  console.log(`Generated sitemap-news.xml with ${articles.length} articles (${urls.length} URLs)`);
}

main().catch(e => { console.error(e); process.exit(1); });