const { Router } = require('express');

const router = Router();

// ── Módulos registrados por fase ─────────────────────────────
// Fase 3: auth
router.use('/auth', require('../modules/auth/auth.routes'));
// Fase 5: events
router.use('/events', require('../modules/events/events.routes'));
// Fase 6: tasks
router.use('/tasks',  require('../modules/tasks/tasks.routes'));
// Fase 7: guests
router.use('/guests',    require('../modules/guests/guests.routes'));
// Fase 8
router.use('/providers', require('../modules/providers/providers.routes'));
router.use('/inventory', require('../modules/inventory/inventory.routes'));
router.use('/budget',    require('../modules/budget/budget.routes'));
// Fase 9: operative
router.use('/operative',     require('../modules/operative/operative.routes'));
// Admin: gestión de usuarios
router.use('/users',         require('../modules/users/users.routes'));
// Fase 10: qr + notifications
router.use('/qr',            require('../modules/qr/qr.routes'));
router.use('/notifications', require('../modules/notifications/notifications.routes'));

// Info base de la API
router.get('/', (_req, res) => {
  res.json({
    api:     'Gesvent API',
    version: 'v1',
    status:  'online',
  });
});

module.exports = router;
