const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const VALID_CATEGORIES = ['custom-coding', 'shopify'];

function validateCategory(category) {
  return VALID_CATEGORIES.includes(category);
}

// PUBLIC: list projects, newest first.
// GET /api/projects                       -> everything, grouped is done client-side
// GET /api/projects?category=shopify       -> just that category
// GET /api/projects?category=shopify&limit=3
router.get('/', (req, res) => {
  const { category, limit } = req.query;

  if (category && !validateCategory(category)) {
    return res.status(400).json({ error: 'category must be "custom-coding" or "shopify".' });
  }

  let sql = 'SELECT id, category, title, description, image_url, project_url, created_at FROM projects';
  const params = [];
  if (category) {
    sql += ' WHERE category = ?';
    params.push(category);
  }
  sql += ' ORDER BY created_at DESC, id DESC';

  let rows = db.prepare(sql).all(...params);

  const parsedLimit = parseInt(limit, 10);
  if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
    rows = rows.slice(0, parsedLimit);
  }

  res.json(rows);
});

// ADMIN (protected): create a project
router.post('/', requireAuth, (req, res) => {
  const { category, title, description = '', image_url = '', project_url = '' } = req.body || {};

  if (!validateCategory(category)) {
    return res.status(400).json({ error: 'category must be "custom-coding" or "shopify".' });
  }
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'title is required.' });
  }

  const result = db
    .prepare(
      `INSERT INTO projects (category, title, description, image_url, project_url)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(category, title.trim(), description, image_url, project_url);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(project);
});

// ADMIN (protected): update a project
router.put('/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found.' });

  const {
    category = existing.category,
    title = existing.title,
    description = existing.description,
    image_url = existing.image_url,
    project_url = existing.project_url,
  } = req.body || {};

  if (!validateCategory(category)) {
    return res.status(400).json({ error: 'category must be "custom-coding" or "shopify".' });
  }
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'title is required.' });
  }

  db.prepare(
    `UPDATE projects
     SET category = ?, title = ?, description = ?, image_url = ?, project_url = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(category, title.trim(), description, image_url, project_url, id);

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  res.json(updated);
});

// ADMIN (protected): delete a project
router.delete('/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Project not found.' });
  res.status(204).send();
});

module.exports = router;
