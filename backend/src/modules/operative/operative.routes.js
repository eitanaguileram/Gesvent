const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('./operative.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

const eventId = [param('eventId').isInt({ min: 1 })];
const id      = [param('id').isInt({ min: 1 })];

router.get('/:eventId/summary',          eventId, ctrl.summary);
router.get('/:eventId/incidents',        eventId, ctrl.listIncidents);
router.post('/:eventId/incidents',       eventId, [
  body('title').trim().notEmpty().isLength({ max: 200 }),
  body('severity').optional().isIn(['low','medium','high','critical']),
], ctrl.createIncident);
router.patch('/incidents/:id/status',    id, ctrl.patchIncidentStatus);
router.delete('/incidents/:id',          id, ctrl.deleteIncident);

module.exports = router;
