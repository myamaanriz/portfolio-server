const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'data.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL CHECK(category IN ('custom-coding','shopify')),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    project_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS social_links (
    platform TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS contact_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    message TEXT NOT NULL,
    email_sent INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Make sure the four social platforms always exist as rows so the footer
// always has something to read, even before the admin sets real values.
const defaultSocials = [
  ['instagram', '', 1],
  ['discord', '', 2],
  ['whatsapp', '', 3],
  ['gmail', '', 4],
];
const insertSocial = db.prepare(
  `INSERT OR IGNORE INTO social_links (platform, value, display_order) VALUES (?, ?, ?)`
);
const seedSocials = db.transaction((rows) => {
  for (const row of rows) insertSocial.run(...row);
});
seedSocials(defaultSocials);

module.exports = db;
