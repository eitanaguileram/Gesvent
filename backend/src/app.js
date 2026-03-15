require('dotenv').config();
const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const morgan  = require('morgan');

const { testConnection }   = require('./config/database');
const { seedAdmin }        = require('./seeds/admin.seed');
const { seedUsers }        = require('./seeds/users.seed');
const { errorHandler }     = require('./middleware/errorHandler');
const healthRoutes         = require('./modules/health/health.routes');
const apiV1Routes          = require('./routes/index');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware global ─────────────────────────────────────────
app.use(helmet());
app.use(cors());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Rutas ─────────────────────────────────────────────────────
app.use('/health',   healthRoutes);
app.use('/api/v1',   apiV1Routes);

// ── 404 ───────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handler (debe ir al final) ─────────────────────────
app.use(errorHandler);

// ── Arranque ──────────────────────────────────────────────────
async function start() {
  try {
    await testConnection();
    console.log('✓ Database connection established');
    await seedAdmin();
    await seedUsers();
  } catch (err) {
    console.error('✗ Database connection failed:', err.message);
    console.error('  The server will start but DB features will fail.');
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 Gesvent API running on port ${PORT}`);
    console.log(`   ENV:    ${process.env.NODE_ENV}`);
    console.log(`   Health: http://localhost:${PORT}/health`);
    console.log(`   API:    http://localhost:${PORT}/api/v1\n`);
  });
}

// Solo arrancar el servidor si este es el módulo principal
// (no cuando se importa en tests)
if (require.main === module) {
  start();
}

module.exports = app;
