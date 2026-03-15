const { Router } = require('express');
const { body, param, validationResult } = require('express-validator');
const { register, login, me, forgotPassword, resetPassword } = require('./auth.controller');
const { authenticate, authorize } = require('../../middleware/auth');

const router = Router();

// ── Validaciones ──────────────────────────────────────────────

const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name too long'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  // role no se acepta en registro público — siempre se asigna 'organizer'
];

const loginRules = [
  body('email').trim().notEmpty().isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

// ── Rutas ─────────────────────────────────────────────────────

router.post('/register',        registerRules, register);
router.post('/login',           loginRules,    login);
router.get('/me',               authenticate,  me);
// Solo admin puede cambiar el rol de un usuario
router.patch('/users/:id/role', authenticate, authorize('admin'), [
  param('id').isInt({ min: 1 }),
  body('role').isIn(['organizer', 'coordinator', 'admin']).withMessage('Invalid role'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

    const { pool } = require('../../config/database');
    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ error: 'User not found' });

    await pool.query('UPDATE users SET role = ? WHERE id = ?', [req.body.role, req.params.id]);
    res.json({ message: 'Role updated', role: req.body.role });
  } catch (err) { next(err); }
});

router.post('/forgot-password', [
  body('email').trim().notEmpty().isEmail().withMessage('Valid email required'),
], forgotPassword);
router.post('/reset-password',  [
  body('token').trim().notEmpty().withMessage('Token required'),
  body('password').notEmpty().isLength({ min: 8 }).withMessage('Password min 8 chars'),
], resetPassword);

module.exports = router;
