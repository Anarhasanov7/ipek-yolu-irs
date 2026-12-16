-- GTDIB data layer schema for Cloudflare D1 (gtdib-db)
-- Applied 2026-12-16 as part of the Supabase -> Cloudflare migration.

CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY,
  title_az TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_az TEXT NOT NULL,
  body_en TEXT NOT NULL,
  image_path TEXT,
  image_alt_az TEXT,
  image_alt_en TEXT,
  kind TEXT NOT NULL DEFAULT 'news',
  source_url TEXT,
  external_image_url TEXT,
  is_published INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT,
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_news_published ON news(is_published, published_at);
CREATE INDEX IF NOT EXISTS idx_news_expires ON news(expires_at);

CREATE TABLE IF NOT EXISTS page_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL,
  country TEXT,
  referrer TEXT,
  device TEXT,
  visitor_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pv_created ON page_views(created_at);
CREATE INDEX IF NOT EXISTS idx_pv_path ON page_views(path);

CREATE TABLE IF NOT EXISTS partner_applications (
  id TEXT PRIMARY KEY,
  org_name TEXT NOT NULL,
  country TEXT,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  website TEXT,
  mission TEXT,
  collaboration_interest TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_partner_status ON partner_applications(status);

CREATE TABLE IF NOT EXISTS member_applications (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  birth_year INTEGER,
  areas_of_interest TEXT,
  motivation TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_member_status ON member_applications(status);