import { PrismaClient } from '../src/generated/prisma/client'

const prisma = new PrismaClient({
  accelerateUrl: process.env['DATABASE_URL']!,
})

async function main() {
  console.log('Seed complete - use the sample data through the app')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
