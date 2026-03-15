const { Router } = require('express');
const { body, param } = require('express-validator');
const { list, getOne, create, update, patchStatus, remove } = require('./guests.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const guestRules = [
  body('event_id').notEmpty().isInt({ min: 1 }).withMessage('Valid event_id required'),
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  body('phone').optional({ values: 'falsy' }).isLength({ max: 30 }),
  body('status').optional().isIn(['pending','confirmed','rejected']),
];

const updateRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('email').optional({ values: 'falsy' }).isEmail(),
  body('phone').optional({ values: 'falsy' }).isLength({ max: 30 }),
  body('status').isIn(['pending','confirmed','rejected']),
];

const idParam = [param('id').isInt({ min: 1 })];

router.get('/',             list);
router.get('/:id',          idParam, getOne);
router.post('/',            guestRules, create);
router.put('/:id',          [...idParam, ...updateRules], update);
router.patch('/:id/status', idParam, patchStatus);
router.delete('/:id',       idParam, remove);

module.exports = router;
