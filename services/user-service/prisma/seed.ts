import bcrypt from 'bcrypt'
import { PrismaClient, UserRole, UserStatus } from '../src/generated/prisma/index.js'

const prisma = new PrismaClient()

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL || 'superadmin@tzw.local'
  const password = process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin123!'
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    console.log('Super admin already exists')
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.user.create({
    data: {
      email,
      firstName: process.env.SUPER_ADMIN_FIRST_NAME || 'Super',
      lastName: process.env.SUPER_ADMIN_LAST_NAME || 'Admin',
      passwordHash,
      role: UserRole.super_admin,
      emailVerified: true,
      isActive: true,
      status: UserStatus.active,
    },
  })
  console.log(`Seeded super admin: ${email}`)
}

main()
  .finally(() => prisma.$disconnect())
