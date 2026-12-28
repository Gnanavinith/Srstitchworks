import dns from 'node:dns';
import mongoose from 'mongoose';

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  try {
    await mongoose.connect(mongoUri);
  } catch (err) {
    // Some Windows/local DNS resolvers refuse SRV lookups needed by mongodb+srv://
    if (mongoUri.startsWith('mongodb+srv://') && err?.syscall === 'querySrv') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(mongoUri);
    } else {
      throw err;
    }
  }

  return mongoose.connection;
}
