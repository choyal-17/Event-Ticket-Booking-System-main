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

describe('Bookings & Cancellation API', () => {
  test('User can book tickets, seats decrease, and total_price is calculated', async () => {
    const { token: userToken } = await createTestUser({ email: 'u1@example.com' });
    const event = await Event.create({
      event_code: 'BK-101',
      name: 'Symphony Night',
      venue: 'Opera House',
      category: 'concert',
      date_time: futureDate(5),
      ticket_price: 45.5,
      available_seats: 10,
    });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(3);
    expect(res.body.total_price).toBe(136.5);
    expect(res.body.status).toBe('confirmed');
    expect(res.body.booking_time).toBeDefined();
    expect(res.body.event.available_seats).toBe(7);

    const refreshed = await Event.findById(event.id);
    expect(refreshed.available_seats).toBe(7);
  });

  test('Rejects invalid ticket counts and overselling without changing available seats', async () => {
    const { token: userToken } = await createTestUser({ email: 'u1@example.com' });
    const event = await Event.create({
      event_code: 'BK-102',
      name: 'Comedy Special',
      venue: 'Club Laugh',
      category: 'theatre',
      date_time: futureDate(5),
      ticket_price: 30,
      available_seats: 4,
    });

    for (const invalidTickets of [0, -2, 1.5, '2']) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: invalidTickets });
      expect(res.status).toBe(422);
    }

    const overRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 });
    expect(overRes.status).toBe(400);
    expect(overRes.body.detail).toMatch(/not enough seats/i);

    const refreshed = await Event.findById(event.id);
    expect(refreshed.available_seats).toBe(4);
  });

  test('Rejects booking for past events', async () => {
    const { token: userToken } = await createTestUser({ email: 'u1@example.com' });
    const pastEvent = await Event.create({
      event_code: 'BK-PAST',
      name: 'Yesterday Game',
      venue: 'City Stadium',
      category: 'sports',
      date_time: pastDate(1),
      ticket_price: 25,
      available_seats: 20,
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.detail).toMatch(/already started or passed/i);
  });

  test('User can view own bookings and cancel once; other users are forbidden', async () => {
    const { token: ownerToken } = await createTestUser({ email: 'owner@example.com' });
    const { token: otherToken } = await createTestUser({ email: 'other@example.com' });

    const event = await Event.create({
      event_code: 'BK-CANCEL',
      name: 'Championship Final',
      venue: 'National Arena',
      category: 'sports',
      date_time: futureDate(6),
      ticket_price: 80,
      available_seats: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.id;

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body).toHaveLength(1);
    expect(myBookingsRes.body[0].id).toBe(bookingId);

    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherCancel.status).toBe(403);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('cancelled');
    expect(cancelRes.body.event.available_seats).toBe(10);

    const cancelTwice = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(cancelTwice.status).toBe(409);
  });

  test('Cannot cancel a booking after the event has started', async () => {
    const { token: ownerToken } = await createTestUser({ email: 'owner@example.com' });
    const event = await Event.create({
      event_code: 'BK-STARTED',
      name: 'Live Gala',
      venue: 'Grand Ballroom',
      category: 'concert',
      date_time: futureDate(2),
      ticket_price: 60,
      available_seats: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    // Move event date_time into the past to simulate event having started
    await Event.findByIdAndUpdate(event.id, { date_time: pastDate(1) });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(cancelRes.status).toBe(400);
    expect(cancelRes.body.detail).toMatch(/after the event has started/i);
  });
});
