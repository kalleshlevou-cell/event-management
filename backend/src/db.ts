import mongoose from 'mongoose';

/**
 * Connects to MongoDB. Tests use a dedicated database so real data is never touched.
 */
export const connectDB = async (): Promise<void> => {
  const isTest = process.env.NODE_ENV === 'test';
  const url =
    isTest
      ? process.env.MONGODB_URL_TEST || process.env.MONGODB_URL || ''
      : process.env.MONGODB_URL || '';
  const dbName = isTest ? 'eventbooking_test' : 'eventbooking';
  await mongoose.connect(url, { dbName });
  console.log(`MongoDB connected successfully (db: ${dbName})`);
};
