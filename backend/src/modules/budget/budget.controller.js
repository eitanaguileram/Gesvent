const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

async function list(req, res, next) {
  try {
    const { event_id } = req.query;
    let query  = 'SELECT * FROM budget WHERE user_id = ?';
    const params = [req.user.id];
    if (event_id) { query += ' AND event_id = ?'; params.push(event_id); }
    query += ' ORDER BY date DESC, created_at DESC';
    const [rows] = await pool.query(query, params);

    // Resumen financiero
    let summary = null;
    if (event_id) {
      const [[s]] = await pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN type='income'  AND status!='cancelled' THEN amount ELSE 0 END), 0) AS total_income,
           COALESCE(SUM(CASE WHEN type='expense' AND status!='cancelled' THEN amount ELSE 0 END), 0) AS total_expense,
           COALESCE(SUM(CASE WHEN type='expense' AND status='pending'    THEN amount ELSE 0 END), 0) AS pending_payments
         FROM budget WHERE event_id = ? AND user_id = ?`,
        [event_id, req.user.id]
      );
      summary = { ...s, balance: s.total_income - s.total_expense };
    }

    res.json({ entries: rows, summary });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { event_id, type, category, description, amount, status, date } = req.body;

    const [ev] = await pool.query('SELECT id FROM events WHERE id = ? AND user_id = ?', [event_id, req.user.id]);
    if (!ev.length) throw createError(404, 'Event not found');

    const [result] = await pool.query(
      'INSERT INTO budget (event_id, user_id, type, category, description, amount, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [event_id, req.user.id, type, category || null, description, amount, status || 'pending', date || null]
    );
    const [rows] = await pool.query('SELECT * FROM budget WHERE id = ?', [result.insertId]);
    res.status(201).json({ entry: rows[0] });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM budget WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Entry not found');

    const { type, category, description, amount, status, date } = req.body;
    await pool.query(
      'UPDATE budget SET type=?, category=?, description=?, amount=?, status=?, date=? WHERE id=?',
      [type, category || null, description, amount, status, date || null, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM budget WHERE id = ?', [req.params.id]);
    res.json({ entry: rows[0] });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM budget WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Entry not found');
    await pool.query('DELETE FROM budget WHERE id = ?', [req.params.id]);
    res.json({ message: 'Entry deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, create, update, remove };
