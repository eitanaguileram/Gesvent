const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

const request = require('supertest');
const app     = require('../app');
const { createTestUser, cleanupTestUser, closePool } = require('./helpers');

afterAll(async () => {
  await cleanupTestUser();
  await closePool();
});

// ─────────────────────────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────────────────────────
describe('POST /api/v1/auth/register', () => {
  it('registra un usuario nuevo y devuelve 201 con token', async () => {
    const ts  = Date.now();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name:     `Test Register ${ts}`,
        email:    `test_reg_${ts}@gesvent.test`,
        password: 'password123',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toHaveProperty('email', `test_reg_${ts}@gesvent.test`);
    expect(res.body.user).toHaveProperty('role', 'organizer');
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('devuelve 409 si el email ya está registrado', async () => {
    const { email } = await createTestUser(app);

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Duplicado', email, password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body).toHaveProperty('error');
  });

  it('devuelve 422 si falta el nombre', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test@gesvent.test', password: 'password123' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si el email es inválido', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test', email: 'no-es-email', password: 'password123' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si la contraseña tiene menos de 8 caracteres', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test', email: `test_short_${Date.now()}@gesvent.test`, password: '123' });

    expect(res.status).toBe(422);
  });

  it('no acepta el campo role en el registro público', async () => {
    const ts  = Date.now();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name:     `Test Role ${ts}`,
        email:    `test_role_${ts}@gesvent.test`,
        password: 'password123',
        role:     'admin',
      });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('organizer');
  });
});

// ─────────────────────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────────────────────
describe('POST /api/v1/auth/login', () => {
  it('inicia sesión con credenciales correctas y devuelve token', async () => {
    const { email, password } = await createTestUser(app);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toHaveProperty('email', email);
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('devuelve 401 con contraseña incorrecta', async () => {
    const { email } = await createTestUser(app);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'contrasenawrong' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  it('devuelve 401 si el email no existe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'noexiste@gesvent.test', password: 'password123' });

    expect(res.status).toBe(401);
  });

  it('devuelve 422 si falta el email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ password: 'password123' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si falta la contraseña', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'alguien@gesvent.test' });

    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// ME
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/auth/me', () => {
  it('devuelve el usuario autenticado', async () => {
    const { token, user } = await createTestUser(app);

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id', user.id);
    expect(res.body).toHaveProperty('email', user.email);
    expect(res.body).not.toHaveProperty('password');
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('devuelve 401 con token inválido', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token.invalido.aqui');

    expect(res.status).toBe(401);
  });
});
