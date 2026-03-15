const { Router } = require('express');
const { param }  = require('express-validator');
const ctrl = require('./notifications.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/',                    ctrl.list);
router.patch('/read-all',          ctrl.markAllRead);
router.patch('/:id/read',          [param('id').isInt({ min: 1 })], ctrl.markRead);
router.post('/push-token',         ctrl.registerPushToken);

module.exports = router;
