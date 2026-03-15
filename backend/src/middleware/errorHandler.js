/**
 * Middleware de manejo de errores centralizado.
 * Debe registrarse DESPUÉS de todas las rutas en app.js.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status || err.statusCode || 500;

  // Log detallado solo en desarrollo
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err);
  } else {
    console.error(`[ERROR] ${status} — ${err.message}`);
  }

  // Error de validación de express-validator
  if (err.type === 'validation') {
    return res.status(422).json({
      error: 'Validation failed',
      details: err.details,
    });
  }

  // Error de duplicado MySQL (ER_DUP_ENTRY)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Resource already exists' });
  }

  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.message,
  });
}

/**
 * Helper para crear errores con status HTTP.
 * Uso: throw createError(404, 'Event not found')
 */
function createError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { errorHandler, createError };
