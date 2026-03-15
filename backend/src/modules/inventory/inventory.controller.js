const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

async function list(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM inventory WHERE user_id = ? ORDER BY name ASC', [req.user.id]
    );
    res.json({ items: rows });
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM inventory WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Item not found');
    res.json({ item: rows[0] });
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { name, category, quantity, unit, status, notes } = req.body;
    const [result] = await pool.query(
      'INSERT INTO inventory (user_id, name, category, quantity, unit, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, category || null, quantity || 0, unit || 'pcs', status || 'available', notes || null]
    );
    const [rows] = await pool.query('SELECT * FROM inventory WHERE id = ?', [result.insertId]);
    res.status(201).json({ item: rows[0] });
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const [existing] = await pool.query(
      'SELECT id FROM inventory WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Item not found');

    const { name, category, quantity, unit, status, notes } = req.body;
    await pool.query(
      'UPDATE inventory SET name=?, category=?, quantity=?, unit=?, status=?, notes=? WHERE id=?',
      [name, category || null, quantity, unit || 'pcs', status, notes || null, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM inventory WHERE id = ?', [req.params.id]);
    res.json({ item: rows[0] });
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM inventory WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Item not found');
    await pool.query('DELETE FROM inventory WHERE id = ?', [req.params.id]);
    res.json({ message: 'Item deleted' });
  } catch (err) { next(err); }
}

// Asignaciones a evento
async function assign(req, res, next) {
  try {
    const { event_id, quantity_assigned } = req.body;
    const itemId = req.params.id;

    const [item] = await pool.query('SELECT * FROM inventory WHERE id = ? AND user_id = ?', [itemId, req.user.id]);
    if (!item.length) throw createError(404, 'Item not found');
    if (item[0].quantity < quantity_assigned) throw createError(422, 'Not enough quantity available');

    const [result] = await pool.query(
      'INSERT INTO event_inventory (event_id, inventory_id, quantity_assigned) VALUES (?, ?, ?)',
      [event_id, itemId, quantity_assigned]
    );
    await pool.query('UPDATE inventory SET status="in_use" WHERE id = ?', [itemId]);
    res.status(201).json({ assignment_id: result.insertId });
  } catch (err) { next(err); }
}

module.exports = { list, getOne, create, update, remove, assign };
