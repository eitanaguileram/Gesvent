const { Router } = require('express');
const { pool } = require('../../config/database');

const router = Router();

/**
 * GET /health
 * Verifica el estado del servicio y la conexión a la base de datos.
 */
router.get('/', async (_req, res, next) => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();

    res.json({
      status:    'ok',
      service:   'gesvent-api',
      version:   '1.0.0',
      database:  'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // DB no disponible — el servicio está degradado pero responde
    res.status(503).json({
      status:    'degraded',
      service:   'gesvent-api',
      version:   '1.0.0',
      database:  'unavailable',
      error:     err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
