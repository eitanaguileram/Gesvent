const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.test') });

const request = require('supertest');
const app     = require('../app');
const { closePool } = require('./helpers');

afterAll(closePool);

describe('GET /health', () => {
  it('devuelve 200 con status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
  });
});

describe('GET /api/v1', () => {
  it('devuelve info de la API', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('api', 'Gesvent API');
    expect(res.body).toHaveProperty('status', 'online');
  });
});

describe('Ruta no existente', () => {
  it('devuelve 404', async () => {
    const res = await request(app).get('/ruta-inexistente');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});
