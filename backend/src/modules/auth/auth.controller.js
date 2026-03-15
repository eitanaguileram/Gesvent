const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const { pool }              = require('../../config/database');
const { createError }       = require('../../middleware/errorHandler');
const { sendPasswordReset } = require('../../services/mail.service');

const JWT_SECRET     = process.env.JWT_SECRET     || 'changeme';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// ── Helpers ───────────────────────────────────────────────────

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function sanitizeUser(user) {
  const { password, ...safe } = user;
  return safe;
}

// ── Controllers ───────────────────────────────────────────────

/**
 * POST /api/v1/auth/register
 */
async function register(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { name, email, password } = req.body;

    // Verificar si el email ya existe
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      throw createError(409, 'Email already registered');
    }

    const hashed = await bcrypt.hash(password, 12);

    // El rol siempre es 'organizer' en el registro público.
    // Solo un admin puede promover usuarios vía /api/v1/users/:id/role
    const DEFAULT_ROLE = 'organizer';

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashed, DEFAULT_ROLE]
    );

    const token = signToken({ id: result.insertId, role: DEFAULT_ROLE });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: result.insertId, name, email, role: DEFAULT_ROLE },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/login
 */
async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const [rows] = await pool.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    const user = rows[0];

    if (!user) {
      throw createError(401, 'Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw createError(401, 'Invalid credentials');
    }

    const token = signToken({ id: user.id, role: user.role });

    res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/auth/me
 * Requiere middleware de autenticación.
 */
async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      throw createError(404, 'User not found');
    }

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/forgot-password
 * Genera un token de 6 dígitos y lo envía por email.
 * Siempre responde con 200 para no revelar si el email existe.
 */
async function forgotPassword(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { email } = req.body;

    const [rows] = await pool.query('SELECT id, name, email FROM users WHERE email = ?', [email]);
    const user = rows[0];

    if (user) {
      // Invalida tokens anteriores del mismo usuario
      await pool.query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
        [user.id]
      );

      // Token de 6 dígitos legible (fácil de copiar desde el email al móvil)
      const token     = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 min

      await pool.query(
        'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
        [user.id, token, expiresAt]
      );

      await sendPasswordReset(user.email, user.name, token);
    }

    // Responde igual exista o no el email (seguridad anti-enumeración)
    res.json({ message: 'If that email exists, a reset code was sent.' });
  } catch (err) { next(err); }
}

/**
 * POST /api/v1/auth/reset-password
 * Valida el token y actualiza la contraseña.
 */
async function resetPassword(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { token, password } = req.body;

    const [rows] = await pool.query(
      `SELECT prt.*, u.name FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token = ?
         AND prt.used_at IS NULL
         AND prt.expires_at > NOW()`,
      [token]
    );

    if (!rows.length) throw createError(400, 'Invalid or expired token');

    const reset  = rows[0];
    const hashed = await bcrypt.hash(password, 12);

    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, reset.user_id]);
    await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [reset.id]);

    res.json({ message: 'Password updated successfully' });
  } catch (err) { next(err); }
}

module.exports = { register, login, me, forgotPassword, resetPassword };
