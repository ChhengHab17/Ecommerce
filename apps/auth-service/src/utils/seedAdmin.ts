import bcrypt from 'bcryptjs';
import prisma from '@packages/lib/prisma';

export const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin seed');
    return;
  }
  const existing = await prisma.users.findUnique({ where: { email } });
  if (existing) return;
  await prisma.users.create({
    data: {
      email,
      name: 'Admin',
      password: await bcrypt.hash(password, 10),
      role: 'admin',
    },
  });
  console.log('Admin account created');
};