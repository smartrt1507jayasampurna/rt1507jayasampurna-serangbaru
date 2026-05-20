import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";
import path from "path";

async function main() {
  const dbUrl = process.env.DATABASE_URL || ("file:" + path.resolve(process.cwd(), "prisma/dev.db"));
  console.log("DB URL:", dbUrl);
  
  const libsql = createClient({ url: dbUrl });
  const adapter = new PrismaLibSql(libsql);

  // @ts-ignore
  const prisma = new PrismaClient({ 
    adapter,
    datasourceUrl: dbUrl // Try datasourceUrl (new in Prisma)
  });

  try {
    console.log("Querying User count...");
    const userCount = await prisma.user.count();
    console.log("User count:", userCount);
    console.log("Success!");
  } catch (error) {
    console.error("Prisma Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
