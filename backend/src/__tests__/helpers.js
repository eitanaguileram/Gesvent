const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

const request = require('supertest');
const { pool } = require('../config/database');

/**
 * Registra un usuario de prueba único y devuelve { token, user, email }
 */
async function createTestUser(app, overrides = {}) {
  const ts    = Date.now();
  const email = overrides.email || `test_${ts}@gesvent.test`;
  const name  = overrides.name  || `Test User ${ts}`;
  const password = overrides.password || 'testpass123';

  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name, email, password });

  if (res.status !== 201) {
    throw new Error(`createTestUser failed: ${JSON.stringify(res.body)}`);
  }

  return { token: res.body.token, user: res.body.user, email, password };
}

/**
 * Inicia sesión y devuelve { token, user }
 */
async function loginUser(app, email, password) {
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });

  if (res.status !== 200) {
    throw new Error(`loginUser failed: ${JSON.stringify(res.body)}`);
  }

  return { token: res.body.token, user: res.body.user };
}

/**
 * Crea un evento de prueba y devuelve el evento creado
 */
async function createTestEvent(app, token, overrides = {}) {
  const res = await request(app)
    .post('/api/v1/events')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title:      overrides.title      || 'Evento de prueba',
      event_date: overrides.event_date || '2027-06-15',
      status:     overrides.status     || 'draft',
      ...overrides,
    });

  if (res.status !== 201) {
    throw new Error(`createTestEvent failed: ${JSON.stringify(res.body)}`);
  }

  return res.body.event;
}

/**
 * Elimina todos los registros de prueba de un usuario por email
 * (cascade delete se encarga de events, tasks, guests, etc.)
 */
async function cleanupTestUser(email) {
  await pool.query('DELETE FROM users WHERE email LIKE ?', ['test_%@gesvent.test']);
}

/**
 * Cierra el pool de conexiones
 */
async function closePool() {
  await pool.end();
}

module.exports = {
  createTestUser,
  loginUser,
  createTestEvent,
  cleanupTestUser,
  closePool,
  pool,
};
