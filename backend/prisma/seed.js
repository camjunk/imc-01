import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

try {
  const password = await bcrypt.hash('123456', 10);

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: { password, role: 'ADMIN' },
    create: {
      username: 'admin',
      password,
      role: 'ADMIN',
    },
  });
} finally {
  await prisma.$disconnect();
}
