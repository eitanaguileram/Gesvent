const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

// ── List ──────────────────────────────────────────────────────
async function list(req, res, next) {
  try {
    const { event_id, status } = req.query;
    let query  = `SELECT g.*, e.title AS event_title
                  FROM guests g JOIN events e ON e.id = g.event_id
                  WHERE g.user_id = ?`;
    const params = [req.user.id];

    if (event_id) { query += ' AND g.event_id = ?'; params.push(event_id); }
    if (status)   { query += ' AND g.status = ?';   params.push(status); }

    query += ' ORDER BY g.name ASC';

    const [rows] = await pool.query(query, params);

    // Resumen de estados para el evento
    let summary = null;
    if (event_id) {
      const [[counts]] = await pool.query(
        `SELECT
           COUNT(*) AS total,
           SUM(status='confirmed') AS confirmed,
           SUM(status='pending')   AS pending,
           SUM(status='rejected')  AS rejected
         FROM guests WHERE event_id = ? AND user_id = ?`,
        [event_id, req.user.id]
      );
      summary = counts;
    }

    res.json({ guests: rows, summary });
  } catch (err) { next(err); }
}

// ── Get one ───────────────────────────────────────────────────
async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM guests WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Guest not found');
    res.json({ guest: rows[0] });
  } catch (err) { next(err); }
}

// ── Create ────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { event_id, name, email, phone, status, notes } = req.body;

    const [ev] = await pool.query(
      'SELECT id FROM events WHERE id = ? AND user_id = ?', [event_id, req.user.id]
    );
    if (!ev.length) throw createError(404, 'Event not found');

    const [result] = await pool.query(
      `INSERT INTO guests (event_id, user_id, name, email, phone, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [event_id, req.user.id, name, email || null, phone || null, status || 'pending', notes || null]
    );

    const [rows] = await pool.query('SELECT * FROM guests WHERE id = ?', [result.insertId]);
    res.status(201).json({ guest: rows[0] });
  } catch (err) { next(err); }
}

// ── Update ────────────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM guests WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Guest not found');

    const { name, email, phone, status, notes } = req.body;

    await pool.query(
      'UPDATE guests SET name=?, email=?, phone=?, status=?, notes=? WHERE id=?',
      [name, email || null, phone || null, status, notes || null, req.params.id]
    );

    const [rows] = await pool.query('SELECT * FROM guests WHERE id = ?', [req.params.id]);
    res.json({ guest: rows[0] });
  } catch (err) { next(err); }
}

// ── Patch status ──────────────────────────────────────────────
async function patchStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['pending','confirmed','rejected'].includes(status)) {
      throw createError(422, 'Invalid status');
    }

    const [existing] = await pool.query(
      'SELECT id FROM guests WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Guest not found');

    await pool.query('UPDATE guests SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Status updated', status });
  } catch (err) { next(err); }
}

// ── Delete ────────────────────────────────────────────────────
async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM guests WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Guest not found');
    await pool.query('DELETE FROM guests WHERE id = ?', [req.params.id]);
    res.json({ message: 'Guest deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, getOne, create, update, patchStatus, remove };
