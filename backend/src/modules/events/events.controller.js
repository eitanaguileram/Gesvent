const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

// ── List ──────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, description, event_date, event_time,
              location, status, capacity, created_at
       FROM events
       WHERE user_id = ?
       ORDER BY event_date ASC`,
      [req.user.id]
    );
    res.json({ events: rows });
  } catch (err) { next(err); }
}

// ── Get one ───────────────────────────────────────────────────
async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Event not found');
    res.json({ event: rows[0] });
  } catch (err) { next(err); }
}

// ── Create ────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { title, description, event_date, event_time, location, status, capacity } = req.body;

    const [result] = await pool.query(
      `INSERT INTO events (user_id, title, description, event_date, event_time, location, status, capacity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, description || null, event_date,
       event_time || null, location || null, status || 'draft', capacity || null]
    );

    const [rows] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);
    res.status(201).json({ event: rows[0] });
  } catch (err) { next(err); }
}

// ── Update ────────────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Event not found');

    const { title, description, event_date, event_time, location, status, capacity } = req.body;

    await pool.query(
      `UPDATE events
       SET title=?, description=?, event_date=?, event_time=?, location=?, status=?, capacity=?
       WHERE id = ?`,
      [title, description || null, event_date, event_time || null,
       location || null, status, capacity || null, req.params.id]
    );

    const [rows] = await pool.query('SELECT * FROM events WHERE id = ?', [req.params.id]);
    res.json({ event: rows[0] });
  } catch (err) { next(err); }
}

// ── Delete ────────────────────────────────────────────────────
async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM events WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Event not found');

    await pool.query('DELETE FROM events WHERE id = ?', [req.params.id]);
    res.json({ message: 'Event deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, getOne, create, update, remove };
