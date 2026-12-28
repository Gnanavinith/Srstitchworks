import 'dotenv/config';
import { connectDB } from './config/db.js';
import { ensureAdminSeeded } from './utils/seedAdmin.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  await connectDB();
  await ensureAdminSeeded();

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`SR Stitch Works API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
