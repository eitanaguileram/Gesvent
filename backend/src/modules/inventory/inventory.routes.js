const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('./inventory.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const rules = [
  body('name').trim().notEmpty().isLength({ max: 150 }),
  body('quantity').notEmpty().isInt({ min: 0 }),
  body('status').optional().isIn(['available','in_use','maintenance']),
];
const id = [param('id').isInt({ min: 1 })];

router.get('/',           ctrl.list);
router.get('/:id',        id, ctrl.getOne);
router.post('/',          rules, ctrl.create);
router.put('/:id',        [...id, ...rules], ctrl.update);
router.delete('/:id',     id, ctrl.remove);
router.post('/:id/assign',id, [body('event_id').notEmpty().isInt(), body('quantity_assigned').notEmpty().isInt({ min: 1 })], ctrl.assign);

module.exports = router;
