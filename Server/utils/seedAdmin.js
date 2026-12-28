import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';

export async function ensureAdminSeeded() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'SR Stitch Works Admin').trim();

  if (!email || !password) {
    return null;
  }

  const existing = await Admin.findOne({ email });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  return Admin.create({
    name,
    email,
    passwordHash,
    role: 'admin',
  });
}
