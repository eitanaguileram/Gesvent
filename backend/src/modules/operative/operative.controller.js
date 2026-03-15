const { validationResult } = require('express-validator');
const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

/**
 * GET /api/v1/operative/:eventId/summary
 * Resumen completo del evento para el modo operativo.
 */
async function summary(req, res, next) {
  try {
    const { eventId } = req.params;
    const uid = req.user.id;

    // Verifica que el evento pertenece al usuario
    const [evRows] = await pool.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?', [eventId, uid]
    );
    if (!evRows.length) throw createError(404, 'Event not found');
    const event = evRows[0];

    // Consultas en paralelo
    const [
      [guestStats],
      [taskStats],
      [providerRows],
      [incidentRows],
    ] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) AS total,
           SUM(status='confirmed') AS confirmed,
           SUM(status='pending')   AS pending,
           SUM(status='rejected')  AS rejected
         FROM guests WHERE event_id = ? AND user_id = ?`,
        [eventId, uid]
      ),
      pool.query(
        `SELECT
           COUNT(*) AS total,
           SUM(status='done')        AS done,
           SUM(status='in_progress') AS in_progress,
           SUM(status='pending')     AS pending,
           SUM(priority='high' AND status != 'done') AS critical_pending
         FROM tasks WHERE event_id = ? AND user_id = ?`,
        [eventId, uid]
      ),
      pool.query(
        `SELECT name, service_type, payment_status, contract_status
         FROM providers WHERE event_id = ? AND user_id = ?
         ORDER BY name ASC`,
        [eventId, uid]
      ),
      pool.query(
        `SELECT * FROM incidents WHERE event_id = ? AND user_id = ?
         ORDER BY FIELD(severity,'critical','high','medium','low'), created_at DESC`,
        [eventId, uid]
      ),
    ]);

    // Tareas críticas sin completar
    const [criticalTasks] = await pool.query(
      `SELECT id, title, assigned_to, status, priority FROM tasks
       WHERE event_id = ? AND user_id = ? AND status != 'done'
       ORDER BY FIELD(priority,'high','medium','low')
       LIMIT 10`,
      [eventId, uid]
    );

    res.json({
      event,
      guests:        guestStats[0],
      tasks:         taskStats[0],
      critical_tasks: criticalTasks,
      providers:     providerRows,
      incidents:     incidentRows,
    });
  } catch (err) { next(err); }
}

// ── Incidencias ───────────────────────────────────────────────

async function listIncidents(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM incidents WHERE event_id = ? AND user_id = ?
       ORDER BY FIELD(severity,'critical','high','medium','low'), created_at DESC`,
      [req.params.eventId, req.user.id]
    );
    res.json({ incidents: rows });
  } catch (err) { next(err); }
}

async function createIncident(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { title, description, severity } = req.body;
    const { eventId } = req.params;

    const [ev] = await pool.query(
      'SELECT id FROM events WHERE id = ? AND user_id = ?', [eventId, req.user.id]
    );
    if (!ev.length) throw createError(404, 'Event not found');

    const [result] = await pool.query(
      'INSERT INTO incidents (event_id, user_id, title, description, severity) VALUES (?, ?, ?, ?, ?)',
      [eventId, req.user.id, title, description || null, severity || 'medium']
    );
    const [rows] = await pool.query('SELECT * FROM incidents WHERE id = ?', [result.insertId]);
    res.status(201).json({ incident: rows[0] });
  } catch (err) { next(err); }
}

async function patchIncidentStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['open','in_progress','resolved'].includes(status)) throw createError(422, 'Invalid status');

    const [existing] = await pool.query(
      'SELECT id FROM incidents WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Incident not found');

    const resolvedAt = status === 'resolved' ? new Date() : null;
    await pool.query(
      'UPDATE incidents SET status = ?, resolved_at = ? WHERE id = ?',
      [status, resolvedAt, req.params.id]
    );
    res.json({ message: 'Status updated', status });
  } catch (err) { next(err); }
}

async function deleteIncident(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM incidents WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Incident not found');
    await pool.query('DELETE FROM incidents WHERE id = ?', [req.params.id]);
    res.json({ message: 'Incident deleted' });
  } catch (err) { next(err); }
}

module.exports = { summary, listIncidents, createIncident, patchIncidentStatus, deleteIncident };
