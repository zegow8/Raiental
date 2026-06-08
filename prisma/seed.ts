// prisma/seed.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('orangpenting', 10)
  
  await prisma.user.upsert({
    where: { email: 'admin@gmail.com' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@gmail.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  })
  
  console.log('✅ Admin seeded: admin@gmail.com / orangpenting')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())