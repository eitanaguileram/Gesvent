const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

async function list(req, res, next) {
  try {
    const { event_id } = req.query;
    let query  = 'SELECT p.*, e.title AS event_title FROM providers p JOIN events e ON e.id = p.event_id WHERE p.user_id = ?';
    const params = [req.user.id];
    if (event_id) { query += ' AND p.event_id = ?'; params.push(event_id); }
    query += ' ORDER BY p.name ASC';
    const [rows] = await pool.query(query, params);
    res.json({ providers: rows });
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM providers WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Provider not found');
    res.json({ provider: rows[0] });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { event_id, name, service_type, contact_name, phone, email,
            contract_status, payment_status, total_amount, paid_amount, notes } = req.body;

    const [ev] = await pool.query('SELECT id FROM events WHERE id = ? AND user_id = ?', [event_id, req.user.id]);
    if (!ev.length) throw createError(404, 'Event not found');

    const [result] = await pool.query(
      `INSERT INTO providers (event_id, user_id, name, service_type, contact_name, phone, email,
        contract_status, payment_status, total_amount, paid_amount, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [event_id, req.user.id, name, service_type || null, contact_name || null,
       phone || null, email || null, contract_status || 'pending',
       payment_status || 'pending', total_amount || 0, paid_amount || 0, notes || null]
    );
    const [rows] = await pool.query('SELECT * FROM providers WHERE id = ?', [result.insertId]);
    res.status(201).json({ provider: rows[0] });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM providers WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Provider not found');

    const { name, service_type, contact_name, phone, email,
            contract_status, payment_status, total_amount, paid_amount, notes } = req.body;

    await pool.query(
      `UPDATE providers SET name=?, service_type=?, contact_name=?, phone=?, email=?,
        contract_status=?, payment_status=?, total_amount=?, paid_amount=?, notes=?
       WHERE id=?`,
      [name, service_type || null, contact_name || null, phone || null, email || null,
       contract_status, payment_status, total_amount || 0, paid_amount || 0, notes || null, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM providers WHERE id = ?', [req.params.id]);
    res.json({ provider: rows[0] });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM providers WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Provider not found');
    await pool.query('DELETE FROM providers WHERE id = ?', [req.params.id]);
    res.json({ message: 'Provider deleted' });
  } catch (err) { next(err); }
}

module.exports = { list, getOne, create, update, remove };
