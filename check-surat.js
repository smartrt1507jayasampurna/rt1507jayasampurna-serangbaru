const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const surats = await prisma.suratRequest.findMany({
    take: 5,
    orderBy: { createdAt: "desc" },
  });
  console.log(JSON.stringify(surats, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
