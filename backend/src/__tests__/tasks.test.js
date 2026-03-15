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
describe('GET /api/v1/tasks', () => {
  it('devuelve 200 con lista de tareas', async () => {
    const res = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('tasks');
    expect(Array.isArray(res.body.tasks)).toBe(true);
  });

  it('filtra por event_id', async () => {
    const res = await request(app)
      .get(`/api/v1/tasks?event_id=${eventoId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    res.body.tasks.forEach(t => {
      expect(t.event_id).toBe(eventoId);
    });
  });

  it('filtra por status', async () => {
    // Crear tarea con status done
    await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Tarea Done', status: 'done', priority: 'low' });

    const res = await request(app)
      .get('/api/v1/tasks?status=done')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    res.body.tasks.forEach(t => {
      expect(t.status).toBe('done');
    });
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app).get('/api/v1/tasks');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────
describe('POST /api/v1/tasks', () => {
  it('crea una tarea correctamente y devuelve 201', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        event_id:    eventoId,
        title:       'Confirmar catering',
        description: 'Llamar al proveedor de catering',
        assigned_to: 'Ana García',
        status:      'pending',
        priority:    'high',
        due_date:    '2027-06-01',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('task');
    expect(res.body.task).toHaveProperty('title', 'Confirmar catering');
    expect(res.body.task).toHaveProperty('priority', 'high');
    expect(res.body.task).toHaveProperty('status', 'pending');
  });

  it('crea tarea sin campos opcionales', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Tarea mínima' });

    expect(res.status).toBe(201);
    expect(res.body.task).toHaveProperty('priority', 'medium'); // default
    expect(res.body.task).toHaveProperty('status', 'pending');  // default
  });

  it('devuelve 422 si falta el título', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si falta el event_id', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Sin evento' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si la prioridad es inválida', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Test', priority: 'urgente' });

    expect(res.status).toBe(422);
  });

  it('devuelve 422 si la fecha tiene formato incorrecto', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Test', due_date: '01/06/2027' });

    expect(res.status).toBe(422);
  });

  it('devuelve 401 sin token', async () => {
    const res = await request(app)
      .post('/api/v1/tasks')
      .send({ event_id: eventoId, title: 'Test' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────
// GET ONE
// ─────────────────────────────────────────────────────────────
describe('GET /api/v1/tasks/:id', () => {
  it('devuelve la tarea por ID', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Tarea GET' });

    const taskId = created.body.task.id;

    const res = await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('task');
    expect(res.body.task.id).toBe(taskId);
  });

  it('devuelve 404 si no existe', async () => {
    const res = await request(app)
      .get('/api/v1/tasks/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 si pertenece a otro usuario', async () => {
    const eventoOtro = await createTestEvent(app, tokenB);
    const createdB   = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ event_id: eventoOtro.id, title: 'Tarea de B' });

    const res = await request(app)
      .get(`/api/v1/tasks/${createdB.body.task.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────────────────────────
// PATCH STATUS
// ─────────────────────────────────────────────────────────────
describe('PATCH /api/v1/tasks/:id/status', () => {
  it('cambia el estado a in_progress', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Progresando' });

    const taskId = created.body.task.id;

    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'in_progress' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'in_progress');
  });

  it('cambia el estado a done', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Completando' });

    const taskId = created.body.task.id;

    const res = await request(app)
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'done' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'done');
  });

  it('devuelve 422 con estado inválido', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Status Inválido' });

    const res = await request(app)
      .patch(`/api/v1/tasks/${created.body.task.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completado' });

    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────
describe('PUT /api/v1/tasks/:id', () => {
  it('actualiza la tarea completa', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'Original' });

    const taskId = created.body.task.id;

    const res = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title:       'Actualizada',
        status:      'in_progress',
        priority:    'high',
        assigned_to: 'Luis Hernández',
      });

    expect(res.status).toBe(200);
    expect(res.body.task).toHaveProperty('title', 'Actualizada');
    expect(res.body.task).toHaveProperty('priority', 'high');
  });

  it('devuelve 404 si no existe', async () => {
    const res = await request(app)
      .put('/api/v1/tasks/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'X', status: 'pending', priority: 'low' });

    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────
describe('DELETE /api/v1/tasks/:id', () => {
  it('elimina una tarea y devuelve 200', async () => {
    const created = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ event_id: eventoId, title: 'A Eliminar' });

    const taskId = created.body.task.id;

    const res = await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it('devuelve 404 si no existe', async () => {
    const res = await request(app)
      .delete('/api/v1/tasks/999999')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('devuelve 404 al intentar eliminar tarea de otro usuario', async () => {
    const eventoOtro = await createTestEvent(app, tokenB);
    const createdB   = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ event_id: eventoOtro.id, title: 'Tarea de B' });

    const res = await request(app)
      .delete(`/api/v1/tasks/${createdB.body.task.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
