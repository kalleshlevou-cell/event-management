import request from 'supertest';
import mongoose from 'mongoose';
import app, { connectDB } from '../index';
import User from '../models/User';

/**
 * Integration test suite for the Event Ticket Booking API.
 * Runs against the configured MongoDB connection under a dedicated
 * test database (eventbooking_test) that is dropped between suites.
 */

let userToken = '';
let adminToken = '';
let eventId = '';

const FUTURE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const registerUser = async (email: string) => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'password123' });
  return res;
};

/** Create an admin directly in the database (admins are never created via the public API). */
const createAdminAndLogin = async (email: string) => {
  await User.create({ name: 'Admin User', email, password: 'password123', role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
  return res.body.token as string;
};

beforeAll(async () => {
  await connectDB();
  await mongoose.connection.db.dropDatabase();

  const user = await registerUser(`user_${Date.now()}@test.com`);
  userToken = user.body.token;
  adminToken = await createAdminAndLogin(`admin_${Date.now()}@test.com`);
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Health', () => {
  it('returns OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

describe('Auth', () => {
  it('registers a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Another User', email: `another_${Date.now()}@test.com`, password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('user');
  });

  it('rejects duplicate email registration', async () => {
    const email = `dup_${Date.now()}@test.com`;
    await request(app).post('/api/auth/register').send({ name: 'Dup', email, password: 'password123' });
    const res = await request(app).post('/api/auth/register').send({ name: 'Dup', email, password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('rejects registration with a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short', email: `short_${Date.now()}@test.com`, password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in with valid credentials', async () => {
    const email = `login_${Date.now()}@test.com`;
    await request(app).post('/api/auth/register').send({ name: 'Login User', email, password: 'password123' });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects login with wrong password', async () => {
    const email = `wrongpw_${Date.now()}@test.com`;
    await request(app).post('/api/auth/register').send({ name: 'Wrong Pw', email, password: 'password123' });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });

  it('rejects protected endpoints without a token', async () => {
    // /api/events is now public; use a genuinely protected endpoint (bookings)
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});

describe('Events', () => {
  it('blocks non-admin from creating events', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventCode: 'NOPE1', name: 'Blocked Event', venue: 'Somewhere', category: 'concert', dateTime: FUTURE, ticketPrice: 50, seatsAvailable: 10 });
    expect(res.status).toBe(403);
  });

  it('lets an admin create an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT001', name: 'Summer Concert', venue: 'Open Air Arena', category: 'concert', dateTime: FUTURE, ticketPrice: 100, seatsAvailable: 50 });
    expect(res.status).toBe(201);
    expect(res.body.event.eventCode).toBe('EVT001');
    expect(res.body.event.seatsAvailable).toBe(50);
    eventId = res.body.event._id;
  });

  it('rejects duplicate event code', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT001', name: 'Duplicate Code', venue: 'Anywhere', category: 'sports', dateTime: FUTURE, ticketPrice: 20, seatsAvailable: 5 });
    expect(res.status).toBe(409);
  });

  it('lists upcoming events only', async () => {
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events.length).toBeGreaterThan(0);
    for (const ev of res.body.events) {
      expect(new Date(ev.dateTime).getTime()).toBeGreaterThan(Date.now());
    }
  });

  it('searches by name', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ q: 'Summer' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events.some((e: any) => e.eventCode === 'EVT001')).toBe(true);
  });

  it('searches by category', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ category: 'sports' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    for (const ev of res.body.events) {
      expect(ev.category).toBe('sports');
    }
  });

  it('searches by price range', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ priceMin: '50', priceMax: '150' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    for (const ev of res.body.events) {
      expect(ev.ticketPrice).toBeGreaterThanOrEqual(50);
      expect(ev.ticketPrice).toBeLessThanOrEqual(150);
    }
  });

  it('updates an event (admin)', async () => {
    const res = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Summer Concert Deluxe' });
    expect(res.status).toBe(200);
    expect(res.body.event.name).toBe('Summer Concert Deluxe');
  });

  it('rejects updating to a duplicate event code', async () => {
    // create a second event
    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT002', name: 'Tech Conference', venue: 'Convention Center', category: 'conference', dateTime: FUTURE, ticketPrice: 300, seatsAvailable: 100 });
    expect(second.status).toBe(201);
    const res = await request(app)
      .put(`/api/events/${second.body.event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT001' });
    expect(res.status).toBe(409);
  });

  it('adds seats (admin)', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(100);
  });

  it('rejects invalid seat additions', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: -5 });
    expect(res.status).toBe(400);
  });
});

describe('Bookings', () => {
  it('books tickets successfully', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(2);
    expect(res.body.booking.totalPrice).toBe(200);
    globalThis.__bookingId = res.body.booking._id;
  });

  it('decreases seats available', async () => {
    const res = await request(app).get(`/api/events/${eventId}`).set('Authorization', `Bearer ${userToken}`);
    expect(res.body.event.seatsAvailable).toBe(98);
  });

  it('rejects zero or fractional tickets', async () => {
    const zero = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 0 });
    expect(zero.status).toBe(400);

    const frac = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(frac.status).toBe(400);
  });

  it('rejects booking more tickets than seats available', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1000 });
    expect(res.status).toBe(400);
  });

  it('rejects booking a past event', async () => {
    const pastEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'PAST01', name: 'Old Event', venue: 'Old Venue', category: 'theatre', dateTime: PAST, ticketPrice: 10, seatsAvailable: 5 });
    // Event creation with a past date is allowed, but booking must fail
    expect(pastEvent.status).toBe(201);
    const res = await request(app)
      .post(`/api/events/${pastEvent.body.event._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
  });

  it('lists my bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.bookings.length).toBeGreaterThan(0);
  });

  it('cancels a booking and returns seats', async () => {
    const bookingId = globalThis.__bookingId as string;
    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('cancelled');

    const ev = await request(app).get(`/api/events/${eventId}`).set('Authorization', `Bearer ${userToken}`);
    expect(ev.body.event.seatsAvailable).toBe(100);
  });

  it('rejects cancelling the same booking twice', async () => {
    const bookingId = globalThis.__bookingId as string;
    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
  });

  it('blocks another user from cancelling my booking', async () => {
    // fresh booking by user
    const book = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(book.status).toBe(201);

    const stranger = await registerUser(`stranger_${Date.now()}@test.com`);
    const res = await request(app)
      .post(`/api/bookings/${book.body.booking._id}/cancel`)
      .set('Authorization', `Bearer ${stranger.body.token}`);
    expect(res.status).toBe(403);
  });
});

describe('Event deletion', () => {
  it('deletes an event (admin) and returns 404 afterwards', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'DEL001', name: 'Doomed Event', venue: 'Nowhere', category: 'other', dateTime: FUTURE, ticketPrice: 5, seatsAvailable: 1 });
    const id = created.body.event._id;
    const del = await request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/events/${id}`).set('Authorization', `Bearer ${userToken}`);
    expect(get.status).toBe(404);
  });
});

describe('Pagination', () => {
  it('returns a limited page with pagination metadata', async () => {
    const res = await request(app)
      .get('/api/events')
      .query({ page: 1, limit: 2 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events.length).toBeLessThanOrEqual(2);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(2);
    expect(res.body.totalPages).toBeGreaterThanOrEqual(1);
    expect(res.body.total).toBeGreaterThanOrEqual(res.body.events.length);
  });

  it('returns an empty page beyond the last one', async () => {
    const res = await request(app)
      .get('/api/events')
      .query({ page: 9999, limit: 5 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events.length).toBe(0);
  });

  it('paginates search results too', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ page: 1, limit: 1 })
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.events.length).toBeLessThanOrEqual(1);
    expect(res.body.limit).toBe(1);
  });
});

describe('Admin stats', () => {
  it('blocks non-admin users', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it('returns aggregated totals and top events for admins', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);

    const t = res.body.totals;
    expect(t.totalEvents).toBeGreaterThanOrEqual(1);
    expect(t.upcomingEvents).toBeGreaterThanOrEqual(1);
    expect(t.totalUsers).toBeGreaterThanOrEqual(2);
    expect(t.totalBookings).toBeGreaterThanOrEqual(2);
    expect(t.confirmedBookings).toBeGreaterThanOrEqual(1);
    expect(t.cancelledBookings).toBeGreaterThanOrEqual(1);
    expect(t.ticketsSold).toBeGreaterThanOrEqual(1);
    expect(t.revenue).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.topEvents)).toBe(true);
    if (res.body.topEvents.length > 0) {
      const top = res.body.topEvents[0];
      expect(top.ticketsSold).toBeGreaterThanOrEqual(1);
      expect(top.name).toBeTruthy();
      expect(typeof top.revenue).toBe('number');
    }
  });
});

describe('Rate limiting', () => {
  it('throttles repeated auth attempts with 429', async () => {
    const email = `rate_${Date.now()}@test.com`;
    let saw429 = false;
    // The limiter allows 20 requests per minute per IP+path; hammer the
    // register endpoint until it is throttled.
    for (let i = 0; i < 25; i++) {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Rate Limit Probe', email: `probe_${i}_${Date.now()}@test.com`, password: 'password123' });
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
    void email;
  });
});
