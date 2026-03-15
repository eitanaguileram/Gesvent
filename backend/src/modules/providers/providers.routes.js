const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('./providers.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const rules = [
  body('event_id').notEmpty().isInt({ min: 1 }),
  body('name').trim().notEmpty().isLength({ max: 150 }),
  body('contract_status').optional().isIn(['pending','signed','cancelled']),
  body('payment_status').optional().isIn(['pending','partial','paid']),
  body('total_amount').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('paid_amount').optional({ values: 'falsy' }).isFloat({ min: 0 }),
];
const updateRules = [
  body('name').trim().notEmpty().isLength({ max: 150 }),
  body('contract_status').isIn(['pending','signed','cancelled']),
  body('payment_status').isIn(['pending','partial','paid']),
];
const id = [param('id').isInt({ min: 1 })];

router.get('/',      ctrl.list);
router.get('/:id',   id, ctrl.getOne);
router.post('/',     rules, ctrl.create);
router.put('/:id',   [...id, ...updateRules], ctrl.update);
router.delete('/:id',id, ctrl.remove);

module.exports = router;
