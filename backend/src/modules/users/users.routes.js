const { Router } = require('express');
const { body, param } = require('express-validator');
const { list, updateRole, deleteAccount } = require('./users.controller');
const { authenticate, authorize }         = require('../../middleware/auth');

const router = Router();

// Ruta accesible para cualquier usuario autenticado
router.delete('/me', authenticate, deleteAccount);

// Las siguientes rutas requieren ser admin
router.use(authenticate, authorize('admin'));

router.get('/', list);

router.patch('/:id/role', [
  param('id').isInt({ min: 1 }),
  body('role').isIn(['organizer', 'coordinator', 'admin']).withMessage('Invalid role'),
], updateRole);

module.exports = router;
