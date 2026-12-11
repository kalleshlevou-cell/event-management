import path from 'path';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import eventRoutes from './routes/events';
import bookingRoutes from './routes/bookings';
import statsRoutes from './routes/stats';
import { connectDB } from './db';

// Always load .env from the backend folder, regardless of the working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();

// CORS — allow localhost in dev and any Vercel/custom domain in prod.
// Set the FRONTEND_URL env var on Render to your Vercel URL, e.g.
// https://event-management-xyz.vercel.app
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'https://event-management-bbk2.onrender.com',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
  // Allow all *.vercel.app previews automatically
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, server-to-server)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        /\.vercel\.app$/.test(origin)
      ) {
        return callback(null, true);
      }
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  })
);
// Gzip responses larger than 1KB (event lists compress very well)
app.use(compression({ threshold: 1024 }));
// Reject oversized bodies early instead of buffering them
app.use(express.json({ limit: '64kb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'OK', message: 'Event Ticket Booking API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', statsRoutes);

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

const startServer = async () => {
  if (process.env.NODE_ENV === 'test') return; // tests use supertest, no listener
  try {
    await connectDB();
    const server = app.listen(PORT);
    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${PORT} is already in use. Another backend instance is probably running.\n` +
            'Stop it first (or close its terminal) and restart this one.'
        );
        process.exit(1);
      }
      throw err;
    });
    server.on('listening', () => console.log(`Server running on port ${PORT}`));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// Re-exported for the test suite and the seed script
export { connectDB };
export default app;
