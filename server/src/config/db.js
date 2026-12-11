import mongoose from 'mongoose';

const globalCache = globalThis;
if (!globalCache._lcsMongooseCache) {
  globalCache._lcsMongooseCache = { conn: null, promise: null };
}

/**
 * Establishes and caches a MongoDB connection (safe for both local server & Vercel Serverless).
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (globalCache._lcsMongooseCache.conn) {
    return globalCache._lcsMongooseCache.conn;
  }

  if (!globalCache._lcsMongooseCache.promise) {
    mongoose.set('strictQuery', true);
    globalCache._lcsMongooseCache.promise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .then((m) => m);
  }

  try {
    globalCache._lcsMongooseCache.conn = await globalCache._lcsMongooseCache.promise;
    return globalCache._lcsMongooseCache.conn;
  } catch (err) {
    globalCache._lcsMongooseCache.promise = null;
    throw err;
  }
}
