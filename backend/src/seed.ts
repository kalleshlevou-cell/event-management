/**
 * Seed script: ensures a default admin account and a set of demo events exist.
 * Safe to run repeatedly; it skips anything that already exists.
 * Usage: npm run seed
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import User from './models/User';
import Event from './models/Event';
import { connectDB } from './db';

dotenv.config();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@eventbooking.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const DEMO_EVENTS = [
  { eventCode: 'EVT-CON-01', name: 'Aurora Nights Live Concert', venue: 'Skyline Open Air Arena', category: 'concert', dateTime: future(7), ticketPrice: 120, seatsAvailable: 120, description: 'An open-air night of ambient and electronic music under the stars.' },
  { eventCode: 'EVT-TEC-02', name: 'FutureStack Developers Conference', venue: 'Grand Convention Center', category: 'conference', dateTime: future(14), ticketPrice: 300, seatsAvailable: 80, description: 'Two days of talks on modern software architecture, AI tooling and platform engineering.' },
  { eventCode: 'EVT-SPT-03', name: 'Metro City Football Derby', venue: 'Central Stadium', category: 'sports', dateTime: future(10), ticketPrice: 85, seatsAvailable: 200, description: 'The biggest local derby of the season. Family friendly.' },
  { eventCode: 'EVT-THR-04', name: 'Hamlet - Modern Stage Revival', venue: 'Riverside Theatre', category: 'theatre', dateTime: future(21), ticketPrice: 60, seatsAvailable: 45, description: 'A contemporary retelling of Shakespeare\u2019s classic tragedy.' },
  { eventCode: 'EVT-FES-05', name: 'Harvest Food & Music Festival', venue: 'Old Town Fairgrounds', category: 'festival', dateTime: future(30), ticketPrice: 40, seatsAvailable: 350, description: 'Local food stalls, craft vendors and live bands all weekend.' },
];

const seed = async () => {
  await connectDB();

  // Ensure admin exists
  let admin = await User.findOne({ email: ADMIN_EMAIL });
  if (!admin) {
    admin = await User.create({ name: 'Event Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
    console.log(`Admin created: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } else {
    console.log('Admin already exists');
  }

  // Ensure demo events exist
  for (const ev of DEMO_EVENTS) {
    const exists = await Event.findOne({ eventCode: ev.eventCode });
    if (!exists) {
      await Event.create({ ...ev, totalSeats: ev.seatsAvailable, createdBy: admin._id });
      console.log(`Seeded event: ${ev.name}`);
    }
  }

  // Ensure a demo regular user exists for easy manual testing
  const demoEmail = 'user@eventbooking.com';
  if (!(await User.findOne({ email: demoEmail }))) {
    await User.create({ name: 'Demo User', email: demoEmail, password: 'user123', role: 'user' });
    console.log(`Demo user created: ${demoEmail} / user123`);
  }

  await mongoose.connection.close();
  console.log('Seed complete');
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
