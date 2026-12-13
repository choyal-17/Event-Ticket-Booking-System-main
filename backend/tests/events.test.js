const request = require('supertest');
const Event = require('../src/models/Event');
const {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  createTestUser,
  futureDate,
  pastDate,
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

describe('Events & RBAC API', () => {
  const sampleEvent = () => ({
    event_code: 'EVT-101',
    name: 'Tech Summit 2027',
    venue: 'Grand Hall',
    category: 'conference',
    date_time: futureDate(10),
    ticket_price: 99.5,
    available_seats: 100,
  });

  test('Admin can create an event; regular user is forbidden (403)', async () => {
    const { token: userToken } = await createTestUser({ email: 'u@example.com', role: 'user' });
    const { token: adminToken } = await createTestUser({ email: 'a@example.com', role: 'admin' });

    const forbiddenRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent());
    expect(forbiddenRes.status).toBe(403);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBeDefined();
    expect(createRes.body.event_code).toBe('EVT-101');
    expect(createRes.body.available_seats).toBe(100);
  });

  test('Rejects duplicate event_code on create and update with 409', async () => {
    const { token: adminToken } = await createTestUser({ email: 'a@example.com', role: 'admin' });

    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());
    expect(first.status).toBe(201);

    const dupCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());
    expect(dupCreate.status).toBe(409);
    expect(dupCreate.body.detail).toMatch(/already exists/i);

    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent(), event_code: 'EVT-102', name: 'Jazz Night' });
    expect(second.status).toBe(201);

    const dupUpdate = await request(app)
      .put(`/api/events/${second.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT-101' });
    expect(dupUpdate.status).toBe(409);
  });

  test('GET /api/events returns only upcoming events sorted by date_time', async () => {
    const { token: userToken } = await createTestUser({ email: 'u@example.com', role: 'user' });

    await Event.create([
      {
        event_code: 'PAST-1',
        name: 'Past Show',
        venue: 'Old Arena',
        category: 'concert',
        date_time: pastDate(3),
        ticket_price: 20,
        available_seats: 10,
      },
      {
        event_code: 'FUT-2',
        name: 'Later Show',
        venue: 'Main Arena',
        category: 'concert',
        date_time: futureDate(14),
        ticket_price: 40,
        available_seats: 25,
      },
      {
        event_code: 'FUT-1',
        name: 'Sooner Show',
        venue: 'Main Arena',
        category: 'concert',
        date_time: futureDate(3),
        ticket_price: 30,
        available_seats: 50,
      },
    ]);

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.map((e) => e.event_code)).toEqual(['FUT-1', 'FUT-2']);
  });

  test('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
    const { token: userToken } = await createTestUser({ email: 'u@example.com', role: 'user' });

    await Event.create([
      {
        event_code: 'S-1',
        name: 'Rock Concert',
        venue: 'Stadium Alpha',
        category: 'concert',
        date_time: futureDate(5),
        ticket_price: 50,
        available_seats: 100,
      },
      {
        event_code: 'S-2',
        name: 'AI Conference',
        venue: 'Tech Center',
        category: 'conference',
        date_time: futureDate(15),
        ticket_price: 150,
        available_seats: 80,
      },
    ]);

    const byCategory = await request(app)
      .get('/api/events/search?category=concert')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCategory.status).toBe(200);
    expect(byCategory.body).toHaveLength(1);
    expect(byCategory.body[0].event_code).toBe('S-1');

    const byPrice = await request(app)
      .get('/api/events/search?min_price=100&max_price=200')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPrice.status).toBe(200);
    expect(byPrice.body).toHaveLength(1);
    expect(byPrice.body[0].event_code).toBe('S-2');

    const invalidPrice = await request(app)
      .get('/api/events/search?min_price=200&max_price=100')
      .set('Authorization', `Bearer ${userToken}`);
    expect(invalidPrice.status).toBe(400);
  });

  test('Admin can update, add seats, and delete an event', async () => {
    const { token: adminToken } = await createTestUser({ email: 'a@example.com', role: 'admin' });
    const { token: userToken } = await createTestUser({ email: 'u@example.com', role: 'user' });

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent());
    const eventId = created.body.id;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Grand Hall B', ticket_price: 120 });
    expect(updated.status).toBe(200);
    expect(updated.body.venue).toBe('Grand Hall B');
    expect(updated.body.ticket_price).toBe(120);

    const userAddSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userAddSeats.status).toBe(403);

    const addedSeats = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addedSeats.status).toBe(200);
    expect(addedSeats.body.available_seats).toBe(150);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(204);
  });
});
