const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

async function main() {
  console.log('DATABASE_URL from env:', process.env.DATABASE_URL);
  const prisma = new PrismaClient();
  try {
    const candidates = await prisma.votingCandidate.findMany();
    console.log('Candidates count:', candidates.length);
  } catch (err) {
    console.error('Prisma Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
