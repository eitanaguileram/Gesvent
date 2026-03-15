/**
 * Fase 10 — QR Placeholder
 *
 * Estos endpoints están preparados para integrarse con una
 * librería de generación de QR (ej. qrcode, @wojtekmaj/react-qr-code)
 * y con un sistema de check-in en tiempo real (ej. Socket.io).
 *
 * Cuando se implemente:
 * 1. npm install qrcode  (backend)
 * 2. Generar un token único por invitado (UUID o hash)
 * 3. Guardar el token en guests.qr_code
 * 4. Devolver imagen QR o data URL al cliente
 * 5. En el check-in: verificar token → marcar asistencia
 */

const { Router } = require('express');
const { param }  = require('express-validator');
const { pool }   = require('../../config/database');
const { authenticate }  = require('../../middleware/auth');
const { createError }   = require('../../middleware/errorHandler');

const router = Router();
router.use(authenticate);

/**
 * GET /api/v1/qr/guest/:guestId
 * Placeholder: devuelve los datos del invitado listos para generar QR.
 * TODO: integrar librería qrcode para devolver imagen real.
 */
router.get('/guest/:guestId', [param('guestId').isInt({ min: 1 })], async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT g.id, g.name, g.email, g.status, g.qr_code,
              e.title AS event_title, e.event_date
       FROM guests g JOIN events e ON e.id = g.event_id
       WHERE g.id = ? AND g.user_id = ?`,
      [req.params.guestId, req.user.id]
    );
    if (!rows.length) throw createError(404, 'Guest not found');

    const guest = rows[0];

    // Genera un token QR si no existe
    if (!guest.qr_code) {
      const token = `GESVENT-${guest.id}-${Date.now()}`;
      await pool.query('UPDATE guests SET qr_code = ? WHERE id = ?', [token, guest.id]);
      guest.qr_code = token;
    }

    res.json({
      guest_id:    guest.id,
      name:        guest.name,
      email:       guest.email,
      status:      guest.status,
      event_title: guest.event_title,
      event_date:  guest.event_date,
      qr_token:    guest.qr_code,
      // TODO: qr_image_url cuando se integre la librería
      _note: 'QR image generation pending — integrate qrcode npm package',
    });
  } catch (err) { next(err); }
});

/**
 * POST /api/v1/qr/checkin/:token
 * Placeholder: verifica el token QR y marca al invitado como confirmado.
 * TODO: agregar campo checked_in_at a guests y emitir evento Socket.io.
 */
router.post('/checkin/:token', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, status FROM guests WHERE qr_code = ?',
      [req.params.token]
    );
    if (!rows.length) throw createError(404, 'Invalid QR token');

    const guest = rows[0];
    if (guest.status !== 'confirmed') {
      await pool.query('UPDATE guests SET status = "confirmed" WHERE id = ?', [guest.id]);
    }

    res.json({
      message:  'Check-in successful',
      guest_id: guest.id,
      name:     guest.name,
      status:   'confirmed',
      // TODO: checked_in_at cuando se agregue el campo
    });
  } catch (err) { next(err); }
});

module.exports = router;
