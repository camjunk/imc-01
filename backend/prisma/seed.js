import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

try {
  const password = await bcrypt.hash('123456', 10);
  const users = [
    {
      username: 'admin',
      role: 'ADMIN',
    },
    {
      username: 'user',
      role: 'USER',
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: { password, role: user.role },
      create: {
        username: user.username,
        password,
        role: user.role,
      },
    });
  }
} finally {
  await prisma.$disconnect();
}
