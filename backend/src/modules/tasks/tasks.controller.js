const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

// ── List (por evento) ─────────────────────────────────────────
async function list(req, res, next) {
  try {
    const { event_id } = req.query;
    let query = `SELECT t.*, e.title AS event_title
                 FROM tasks t
                 JOIN events e ON e.id = t.event_id
                 WHERE t.user_id = ?`;
    const params = [req.user.id];

    if (event_id) {
      query += ' AND t.event_id = ?';
      params.push(event_id);
    }

    query += ' ORDER BY FIELD(t.priority,"high","medium","low"), t.due_date ASC';

    const [rows] = await pool.query(query, params);
    res.json({ tasks: rows });
  } catch (err) { next(err); }
}

// ── Get one ───────────────────────────────────────────────────
async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, e.title AS event_title FROM tasks t
       JOIN events e ON e.id = t.event_id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Task not found');
    res.json({ task: rows[0] });
  } catch (err) { next(err); }
}

// ── Create ────────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { event_id, title, description, assigned_to, status, priority, due_date } = req.body;

    // Verificar que el evento pertenece al usuario
    const [ev] = await pool.query('SELECT id FROM events WHERE id = ? AND user_id = ?', [event_id, req.user.id]);
    if (!ev.length) throw createError(404, 'Event not found');

    const [result] = await pool.query(
      `INSERT INTO tasks (event_id, user_id, title, description, assigned_to, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [event_id, req.user.id, title, description || null,
       assigned_to || null, status || 'pending', priority || 'medium', due_date || null]
    );

    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
    res.status(201).json({ task: rows[0] });
  } catch (err) { next(err); }
}

// ── Update ────────────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Task not found');

    const { title, description, assigned_to, status, priority, due_date } = req.body;

    await pool.query(
      `UPDATE tasks SET title=?, description=?, assigned_to=?, status=?, priority=?, due_date=?
       WHERE id = ?`,
      [title, description || null, assigned_to || null, status, priority, due_date || null, req.params.id]
    );

    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ task: rows[0] });
  } catch (err) { next(err); }
}

// ── Patch status (cambio rápido de estado) ────────────────────
async function patchStatus(req, res, next) {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'in_progress', 'done'];
    if (!allowed.includes(status)) throw createError(422, 'Invalid status');

    const [existing] = await pool.query(
      'SELECT id FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Task not found');

    await pool.query('UPDATE tasks SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Status updated', status });
  } catch (err) { next(err); }
}

// ── Delete ────────────────────────────────────────────────────
async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Task not found');
    await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, getOne, create, update, patchStatus, remove };
