const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

const request = require('supertest');
const app     = require('../app');
const { createTestUser, createTestEvent, cleanupTestUser, closePool } = require('./helpers');

let token;
let tokenB;
let eventoId;

beforeAll(async () => {
  const a = await createTestUser(app);
  token   = a.token;

  const b = await createTestUser(app);
  tokenB  = b.token;

  const evento = await createTestEvent(app, token);
  eventoId = evento.id;
});

afterAll(async () => {
  await cleanupTestUser();
  await closePool();
});

// ─────────────────────────────────────────────────────────────
// LIST
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/guests', () => {
  it('devuelve 200 con lista de invitados', async () => {
    const res = await request(app)
      .get('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('guests');
    expect(Array.isArray(res.body.guests)).toBe(true);
  });

  it('filtra por event_id e incluye resumen', async () => {
    const res = await request(app)
      .get(`/api/v1/guests?event_id=${eventoId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('summary');
    if (res.body.summary) {
      expect(res.body.summary).toHaveProperty('total');
    }
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app).get('/api/v1/guests');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────
describe('POST /api/v1/guests', () => {
  it('agrega un invitado correctamente y devuelve 201', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        event_id: eventoId,
        name:     'Juan Pérez',
        email:    'juan@ejemplo.com',
        phone:    '6641234567',
        status:   'pending',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('guest');
    expect(res.body.guest).toHaveProperty('name', 'Juan Pérez');
    expect(res.body.guest).toHaveProperty('status', 'pending');
  });

  it('agrega invitado sin email ni teléfono (campos opcionales)', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'Sin Contacto' });

    expect(res.status).toBe(201);
    expect(res.body.guest.email).toBeNull();
    expect(res.body.guest.phone).toBeNull();
  });

  it('devuelve 422 si falta el nombre', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si falta el event_id', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Sin evento' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 con email con formato inválido', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'Test', email: 'no-es-email' });

    expect(res.status).toBe(422);
  });

  it('devuelve 404 si event_id no pertenece al usuario', async () => {
    const eventoOtro = await createTestEvent(app, tokenB);

    const res = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoOtro.id, name: 'Intruso' });

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error', 'Event not found');
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app)
      .post('/api/v1/guests')
      .send({ event_id: eventoId, name: 'Test' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// GET ONE
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/guests/:id', () => {
  it('devuelve el invitado por ID', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'Invitado GET' });

    const guestId = created.body.guest.id;

    const res = await request(app)
      .get(`/api/v1/guests/${guestId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.guest.id).toBe(guestId);
  });

  it('devuelve 404 si no existe', async () => {
    const res = await request(app)
      .get('/api/v1/guests/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────────────────────────
// PATCH STATUS
// ─────────────────────────────────────────────────────────────
describe('PATCH /api/v1/guests/:id/status', () => {
  it('cambia estado a confirmed', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'A Confirmar' });

    const guestId = created.body.guest.id;

    const res = await request(app)
      .patch(`/api/v1/guests/${guestId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'confirmed');
  });

  it('cambia estado a rejected', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'A Rechazar' });

    const guestId = created.body.guest.id;

    const res = await request(app)
      .patch(`/api/v1/guests/${guestId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'rejected' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'rejected');
  });

  it('devuelve 422 con estado inválido', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'Test Status' });

    const res = await request(app)
      .patch(`/api/v1/guests/${created.body.guest.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'invalido' });

    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────
describe('PUT /api/v1/guests/:id', () => {
  it('actualiza los datos del invitado', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'Original' });

    const guestId = created.body.guest.id;

    const res = await request(app)
      .put(`/api/v1/guests/${guestId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Actualizado', status: 'confirmed' });

    expect(res.status).toBe(200);
    expect(res.body.guest).toHaveProperty('name', 'Actualizado');
    expect(res.body.guest).toHaveProperty('status', 'confirmed');
  });
});

// ─────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────
describe('DELETE /api/v1/guests/:id', () => {
  it('elimina un invitado y devuelve 200', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'A Eliminar' });

    const guestId = created.body.guest.id;

    const res = await request(app)
      .delete(`/api/v1/guests/${guestId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it('devuelve 404 al consultar un invitado eliminado', async () => {
    const created = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, name: 'A Eliminar 2' });

    const guestId = created.body.guest.id;

    await request(app)
      .delete(`/api/v1/guests/${guestId}`)
      .set('Authorization', `Bearer ${token}`);

    const res = await request(app)
      .get(`/api/v1/guests/${guestId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 si no existe', async () => {
    const res = await request(app)
      .delete('/api/v1/guests/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
