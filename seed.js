require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;

if (!username || !password) {
  console.error('Set ADMIN_USERNAME and ADMIN_PASSWORD in your .env file before seeding.');
  process.exit(1);
}

const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(username);

if (existing) {
  console.log(`Admin user "${username}" already exists. No changes made.`);
} else {
  const hash = bcrypt.hashSync(password, 12);
  db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(username, hash);
  console.log(`Created admin user "${username}". You can log in at /admin now.`);
}

// Seed starting social values from the requirements doc, only if still blank.
const initialValues = {
  instagram: 'lindar.lovett',
  discord: 'lindar.lovett',
  whatsapp: '',
  gmail: 'lindarlovett1@gmail.com',
};

const getSocial = db.prepare('SELECT value FROM social_links WHERE platform = ?');
const setSocial = db.prepare('UPDATE social_links SET value = ? WHERE platform = ?');

for (const [platform, value] of Object.entries(initialValues)) {
  const row = getSocial.get(platform);
  if (row && !row.value) {
    setSocial.run(value, platform);
  }
}

console.log('Social links seeded (editable anytime from the admin panel).');
