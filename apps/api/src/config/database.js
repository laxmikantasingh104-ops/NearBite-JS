import mongoose from 'mongoose';
import { env } from './env.js';

let transactionSupportCache = null;

mongoose.set('strictQuery', true);

export async function connectDatabase(uri = env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
    autoIndex: !env.isProd, // Build indexes explicitly in production via scripts or controlled startup
  });

  transactionSupportCache = null;
  return mongoose.connection;
}

export async function disconnectDatabase() {
  transactionSupportCache = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function supportsTransactions() {
  if (transactionSupportCache !== null) return transactionSupportCache;
  if (mongoose.connection.readyState !== 1) return false;
  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    // Replica sets (setName) or mongos (msg === 'isdbgrid') support multi-document transactions.
    transactionSupportCache = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    transactionSupportCache = false;
  }
  return transactionSupportCache;
}

export async function runWithOptionalTransaction(work) {
  const canUseTxn = await supportsTransactions();
  if (!canUseTxn) {
    return work(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export function getDatabaseHealth() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    status: stateMap[mongoose.connection.readyState] || 'unknown',
    name: mongoose.connection.name || null,
    readyState: mongoose.connection.readyState,
  };
}
