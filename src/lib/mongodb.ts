import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "";

type MongooseCache = { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalWithMongoose = global as typeof globalThis & { mongooseCache?: MongooseCache };
const cache = globalWithMongoose.mongooseCache || { connection: null, promise: null };
globalWithMongoose.mongooseCache = cache;

export function isDatabaseConfigured() {
  return Boolean(MONGODB_URI && !MONGODB_URI.includes("<") && !MONGODB_URI.includes("USERNAME"));
}

export async function connectDatabase() {
  if (!isDatabaseConfigured()) throw new Error("MongoDB is not configured. Add a valid MONGODB_URI to .env.");
  if (cache.connection) return cache.connection;
  if (!cache.promise) cache.promise = mongoose.connect(MONGODB_URI, {
    bufferCommands: false,
    dbName: process.env.MONGODB_DB_NAME || "radio_pacis",
    serverSelectionTimeoutMS: 10_000,
    socketTimeoutMS: 20_000,
    maxPoolSize: 10,
  });
  try {
    cache.connection = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.connection;
}
