const express = require('express');
const nodemailer = require('nodemailer');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE) === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

// PUBLIC: "Start a Project" form submits here.
router.post('/', async (req, res) => {
  const { name, 'contact-info': contactInfo, message } = req.body || {};

  if (!name || !contactInfo || !message) {
    return res.status(400).json({ error: 'name, contact-info, and message are all required.' });
  }

  const insert = db.prepare(
    `INSERT INTO contact_submissions (name, contact_info, message) VALUES (?, ?, ?)`
  );
  const result = insert.run(name.trim(), contactInfo.trim(), message.trim());

  let emailSent = false;
  try {
    await getTransporter().sendMail({
      from: `"Portfolio Site" <${process.env.SMTP_USER}>`,
      to: process.env.CONTACT_TO_EMAIL,
      replyTo: contactInfo.trim(),
      subject: `New project inquiry from ${name.trim()}`,
      text: `Name: ${name}\nContact: ${contactInfo}\n\nMessage:\n${message}`,
      html: `<p><strong>Name:</strong> ${name}</p><p><strong>Contact:</strong> ${contactInfo}</p><p><strong>Message:</strong></p><p>${String(message).replace(/\n/g, '<br>')}</p>`,
    });
    emailSent = true;
    db.prepare('UPDATE contact_submissions SET email_sent = 1 WHERE id = ?').run(result.lastInsertRowid);
  } catch (err) {
    // We still saved the submission to the database, so nothing is lost even
    // if the email fails (e.g. bad SMTP credentials). Surface this in the logs.
    console.error('Failed to send contact email:', err.message);
  }

  res.status(201).json({ received: true, emailSent });
});

// ADMIN (protected): view past submissions as a backup / in case an email bounced.
router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM contact_submissions ORDER BY created_at DESC')
    .all();
  res.json(rows);
});

module.exports = router;
