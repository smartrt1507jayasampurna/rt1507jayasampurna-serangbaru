import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  try {
    const warga = await prisma.warga.findMany({
      include: {
        kartuKeluarga: true
      }
    });
    console.log("Success! Found", warga.length, "warga.");
  } catch (err: any) {
    console.error("Prisma Error:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
