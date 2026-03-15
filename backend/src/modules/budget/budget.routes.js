const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('./budget.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const rules = [
  body('event_id').notEmpty().isInt({ min: 1 }),
  body('type').isIn(['income','expense']),
  body('description').trim().notEmpty().isLength({ max: 255 }),
  body('amount').notEmpty().isFloat({ min: 0 }),
  body('status').optional().isIn(['pending','paid','cancelled']),
  body('date').optional({ values: 'falsy' }).isDate(),
];
const updateRules = [
  body('type').isIn(['income','expense']),
  body('description').trim().notEmpty(),
  body('amount').notEmpty().isFloat({ min: 0 }),
  body('status').isIn(['pending','paid','cancelled']),
];
const id = [param('id').isInt({ min: 1 })];

router.get('/',      ctrl.list);
router.post('/',     rules, ctrl.create);
router.put('/:id',   [...id, ...updateRules], ctrl.update);
router.delete('/:id',id, ctrl.remove);

module.exports = router;
