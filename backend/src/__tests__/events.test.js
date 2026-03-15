const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

const request = require('supertest');
const app     = require('../app');
const { createTestUser, createTestEvent, cleanupTestUser, closePool } = require('./helpers');

let token;
let userId;
let tokenB; // segundo usuario para tests de autorización cruzada

beforeAll(async () => {
  const a = await createTestUser(app);
  token   = a.token;
  userId  = a.user.id;

  const b = await createTestUser(app);
  tokenB  = b.token;
});

afterAll(async () => {
  await cleanupTestUser();
  await closePool();
});

// ─────────────────────────────────────────────────────────────
// LIST
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/events', () => {
  it('devuelve 200 con array de eventos del usuario', async () => {
    const res = await request(app)
      .get('/api/v1/events')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('events');
    expect(Array.isArray(res.body.events)).toBe(true);
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app).get('/api/v1/events');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────
describe('POST /api/v1/events', () => {
  it('crea un evento correctamente y devuelve 201', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title:      'Congreso Tecnología 2027',
        description: 'Evento de prueba',
        event_date: '2027-09-20',
        event_time: '09:00',
        location:   'UABC Campus Mexicali',
        status:     'draft',
        capacity:   200,
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('event');
    expect(res.body.event).toHaveProperty('title', 'Congreso Tecnología 2027');
    expect(res.body.event).toHaveProperty('status', 'draft');
  });

  it('devuelve 422 si falta el título', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_date: '2027-09-20' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si falta la fecha', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Sin fecha' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si la fecha tiene formato inválido', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Fecha mal', event_date: '20-09-2027' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si el status es inválido', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test', event_date: '2027-09-20', status: 'invalido' });

    expect(res.status).toBe(422);
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app)
      .post('/api/v1/events')
      .send({ title: 'Test', event_date: '2027-09-20' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// GET ONE
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/events/:id', () => {
  it('devuelve el evento por ID', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app)
      .get(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('event');
    expect(res.body.event.id).toBe(evento.id);
  });

  it('devuelve 404 si el evento no existe', async () => {
    const res = await request(app)
      .get('/api/v1/events/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 si el evento pertenece a otro usuario', async () => {
    const evento = await createTestEvent(app, tokenB);

    const res = await request(app)
      .get(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 401 sin token', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app).get(`/api/v1/events/${evento.id}`);
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────
describe('PUT /api/v1/events/:id', () => {
  it('actualiza un evento y devuelve los datos nuevos', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app)
      .put(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title:      'Título actualizado',
        event_date: '2027-10-01',
        status:     'active',
      });

    expect(res.status).toBe(200);
    expect(res.body.event).toHaveProperty('title', 'Título actualizado');
    expect(res.body.event).toHaveProperty('status', 'active');
  });

  it('devuelve 404 si el evento no existe', async () => {
    const res = await request(app)
      .put('/api/v1/events/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'X', event_date: '2027-01-01', status: 'draft' });

    expect(res.status).toBe(404);
  });

  it('devuelve 404 al intentar editar evento de otro usuario', async () => {
    const evento = await createTestEvent(app, tokenB);

    const res = await request(app)
      .put(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Hack', event_date: '2027-01-01', status: 'draft' });

    expect(res.status).toBe(404);
  });

  it('devuelve 401 sin token', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app)
      .put(`/api/v1/events/${evento.id}`)
      .send({ title: 'X', event_date: '2027-01-01', status: 'draft' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────
describe('DELETE /api/v1/events/:id', () => {
  it('elimina un evento y devuelve 200', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app)
      .delete(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message');
  });

  it('devuelve 404 tras eliminar si se consulta de nuevo', async () => {
    const evento = await createTestEvent(app, token);
    await request(app)
      .delete(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    const res = await request(app)
      .get(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 si el evento no existe', async () => {
    const res = await request(app)
      .delete('/api/v1/events/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 al intentar eliminar evento de otro usuario', async () => {
    const evento = await createTestEvent(app, tokenB);

    const res = await request(app)
      .delete(`/api/v1/events/${evento.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 401 sin token', async () => {
    const evento = await createTestEvent(app, token);

    const res = await request(app).delete(`/api/v1/events/${evento.id}`);
    expect(res.status).toBe(401);
  });
});
