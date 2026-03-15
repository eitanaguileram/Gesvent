const { pool }        = require('../../config/database');
const { createError } = require('../../middleware/errorHandler');

/**
 * GET /api/v1/notifications
 * Lista notificaciones del usuario autenticado.
 */
async function list(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    const unread = rows.filter(n => !n.read_at).length;
    res.json({ notifications: rows, unread });
  } catch (err) { next(err); }
}

/**
 * PATCH /api/v1/notifications/:id/read
 * Marca una notificación como leída.
 */
async function markRead(req, res, next) {
  try {
    const [existing] = await pool.query(
      'SELECT id FROM notifications WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!existing.length) throw createError(404, 'Notification not found');
    await pool.query('UPDATE notifications SET read_at = NOW() WHERE id = ?', [req.params.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) { next(err); }
}

/**
 * PATCH /api/v1/notifications/read-all
 * Marca todas las notificaciones como leídas.
 */
async function markAllRead(req, res, next) {
  try {
    await pool.query(
      'UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL',
      [req.user.id]
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) { next(err); }
}

/**
 * POST /api/v1/notifications/push-token
 * Registra el Expo Push Token del dispositivo.
 * TODO: usar este token para enviar push notifications con Expo.
 */
async function registerPushToken(req, res, next) {
  try {
    const { token, platform } = req.body;
    if (!token || !platform) throw createError(422, 'token and platform required');
    if (!['ios','android'].includes(platform)) throw createError(422, 'platform must be ios or android');

    await pool.query(
      `INSERT INTO push_tokens (user_id, token, platform)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), platform = VALUES(platform)`,
      [req.user.id, token, platform]
    );
    res.json({ message: 'Push token registered' });
  } catch (err) { next(err); }
}

/**
 * Helper interno para crear notificaciones desde otros módulos.
 * Uso: await notify(userId, 'reminder', 'Evento mañana', 'Boda Martínez es mañana')
 */
async function notify(userId, type, title, body, data = null) {
  await pool.query(
    'INSERT INTO notifications (user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?)',
    [userId, type, title, body, data ? JSON.stringify(data) : null]
  );
}

module.exports = { list, markRead, markAllRead, registerPushToken, notify };
