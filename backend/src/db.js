import mongoose from 'mongoose';
import { config } from './config.js';
export async function connectDB() {
  let uri = config.MONGODB_URI;
  // `MONGODB_URI=memory` spins up a throwaway MongoDB — handy for demos and tests.
  if (uri === 'memory') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
    uri = mem.getUri('devmentor');
    console.log('🧪 Using in-memory MongoDB (data is lost on restart)');
  }
  // Atlas URIs often have no database name (…mongodb.net/?…), which would mean the
  // default "test" database. Use "devmentor" unless the URI names one explicitly.
  const hasDbName = /^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(uri);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    ...(hasDbName ? {} : { dbName: 'devmentor' }),
    serverSelectionTimeoutMS: 10_000,
  });
  console.log(`✅ MongoDB connected (db: ${mongoose.connection.name})`);
}
