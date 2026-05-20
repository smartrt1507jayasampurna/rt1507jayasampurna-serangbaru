const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const surats = await prisma.suratRequest.findMany();
  console.log('SURATS:', JSON.stringify(surats, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
