const { Router } = require('express');
const { body, param } = require('express-validator');
const { list, getOne, create, update, remove } = require('./events.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

const eventRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('event_date').notEmpty().isDate().withMessage('Valid date required (YYYY-MM-DD)'),
  body('status').optional().isIn(['draft','active','completed','cancelled']),
  body('capacity').optional({ values: 'falsy' }).isInt({ min: 1 }),
];

const idParam = [
  param('id').isInt({ min: 1 }).withMessage('Invalid event id'),
];

router.get('/',           list);
router.get('/:id',        idParam, getOne);
router.post('/',          eventRules, create);
router.put('/:id',        [...idParam, ...eventRules], update);
router.delete('/:id',     idParam, remove);

module.exports = router;
