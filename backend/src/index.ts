import path from 'path';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import eventRoutes from './routes/events';
import bookingRoutes from './routes/bookings';

// Always load .env from the backend folder, regardless of the working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000'],
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', message: 'Event Ticket Booking API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error', error: err.message });
});

const PORT = process.env.PORT || 5000;
// Prefer the dedicated test connection string when running under Jest
const MONGODB_URL =
  process.env.NODE_ENV === 'test'
    ? process.env.MONGODB_URL_TEST || process.env.MONGODB_URL || ''
    : process.env.MONGODB_URL || '';

export const connectDB = async () => {
  const dbName = process.env.NODE_ENV === 'test' ? 'eventbooking_test' : 'eventbooking';
  await mongoose.connect(MONGODB_URL, { dbName });
  console.log(`MongoDB connected successfully (db: ${dbName})`);
};

const startServer = async () => {
  if (process.env.NODE_ENV === 'test') return; // tests use supertest, no listener
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
