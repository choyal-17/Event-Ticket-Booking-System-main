const request = require('supertest');
const {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
} = require('./testHelper');

beforeAll(async () => {
  await setupTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

describe('Health & CORS', () => {
  test('GET /api/health returns ok with MERN stack indicator', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', stack: 'MERN' });
  });

  test('CORS allows configured frontend origin', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('Unknown route returns 404 with detail message', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.detail).toBe('Route not found.');
  });
});
