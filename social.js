const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const VALID_PLATFORMS = ['instagram', 'discord', 'whatsapp', 'gmail'];

// PUBLIC: footer reads this to render icons. Always returns all 4 platforms
// (even ones with an empty value) so the icon stays visible either way.
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT platform, value FROM social_links ORDER BY display_order ASC').all();
  res.json(rows);
});

// ADMIN (protected): update one platform's value
router.put('/:platform', requireAuth, (req, res) => {
  const { platform } = req.params;
  const { value = '' } = req.body || {};

  if (!VALID_PLATFORMS.includes(platform)) {
    return res.status(400).json({ error: `platform must be one of: ${VALID_PLATFORMS.join(', ')}` });
  }

  db.prepare('UPDATE social_links SET value = ? WHERE platform = ?').run(value.trim(), platform);
  const updated = db.prepare('SELECT platform, value FROM social_links WHERE platform = ?').get(platform);
  res.json(updated);
});

module.exports = router;
