import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  try {
    console.log("Adding candidate via Prisma...");
    const candidate = await prisma.votingCandidate.create({
      data: {
        noUrut: 99,
        nama: "Test AI",
        visi: "Visi AI",
        misi: "Misi AI",
        votes: 0
      }
    });
    console.log("Candidate created:", candidate);
  } catch (error) {
    console.error("Error creating candidate:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
