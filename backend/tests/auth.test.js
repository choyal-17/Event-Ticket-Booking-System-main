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

describe('Authentication API', () => {
  test('POST /api/auth/register creates a new user with role=user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('Alice Johnson');
    expect(res.body.email).toBe('alice@example.com');
    expect(res.body.role).toBe('user');
    expect(res.body.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.detail).toMatch(/already registered/i);
  });

  test('POST /api/auth/register rejects weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'short',
    });

    expect(res.status).toBe(422);
    expect(res.body.detail).toBeDefined();
  });

  test('POST /api/auth/login returns JWT and user profile on valid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.access_token).toBeDefined();
    expect(res.body.token_type).toBe('bearer');
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.role).toBe('user');
  });

  test('POST /api/auth/login rejects invalid password with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword1',
    });

    expect(res.status).toBe(401);
    expect(res.body.detail).toMatch(/invalid email or password/i);
  });

  test('Protected endpoints reject requests without Bearer token', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidRes.status).toBe(401);
  });
});
