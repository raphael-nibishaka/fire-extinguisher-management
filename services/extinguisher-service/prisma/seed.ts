import { PrismaClient, ExtinguisherStatus } from '../src/generated/prisma/index.js'

const prisma = new PrismaClient()

async function main() {
  const count = await prisma.fireExtinguisher.count()
  if (count > 0) return

  await prisma.fireExtinguisher.createMany({
    data: [
      {
        serialNumber: 'FE-2023-001',
        location: 'North Wing',
        building: 'HQ',
        type: 'CO2',
        size: '5kg',
        status: ExtinguisherStatus.active,
        expiryDate: new Date('2025-05-24'),
      },
      {
        serialNumber: 'FE-2023-042',
        location: 'Data Center',
        building: 'HQ',
        type: 'H2O',
        size: '9L',
        status: ExtinguisherStatus.expired,
        expiryDate: new Date('2024-01-12'),
      },
      {
        serialNumber: 'FE-2023-089',
        location: 'East Reception',
        type: 'DRY POWDER',
        status: ExtinguisherStatus.due_for_inspection,
        expiryDate: new Date('2024-03-15'),
      },
    ],
  })
  console.log('Seeded sample extinguishers')
}

main().finally(() => prisma.$disconnect())
