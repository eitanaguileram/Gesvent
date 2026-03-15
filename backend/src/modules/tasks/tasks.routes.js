const { Router } = require('express');
const { body, param } = require('express-validator');
const { list, getOne, create, update, patchStatus, remove } = require('./tasks.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const taskRules = [
  body('event_id').notEmpty().isInt({ min: 1 }).withMessage('Valid event_id required'),
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('status').optional().isIn(['pending','in_progress','done']),
  body('priority').optional().isIn(['low','medium','high']),
  body('due_date').optional({ values: 'falsy' }).isDate().withMessage('Valid date (YYYY-MM-DD)'),
];

const updateRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('status').isIn(['pending','in_progress','done']),
  body('priority').isIn(['low','medium','high']),
  body('due_date').optional({ values: 'falsy' }).isDate(),
];

const idParam = [param('id').isInt({ min: 1 })];

router.get('/',              list);
router.get('/:id',           idParam, getOne);
router.post('/',             taskRules, create);
router.put('/:id',           [...idParam, ...updateRules], update);
router.patch('/:id/status',  idParam, patchStatus);
router.delete('/:id',        idParam, remove);

module.exports = router;
