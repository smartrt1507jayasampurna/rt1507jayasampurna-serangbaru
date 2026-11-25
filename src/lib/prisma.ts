import { PrismaClient } from "@prisma/client";

// Clean env variables from accidental surrounding quotes, spaces, and ensure pgbouncer=true
if (process.env.DATABASE_URL) {
  let url = process.env.DATABASE_URL.trim().replace(/^["']|["']$/g, "");
  if (url.includes("pooler.supabase.com") || url.includes(":6543")) {
    if (!url.includes("pgbouncer=true")) {
      const sep = url.includes("?") ? "&" : "?";
      url = `${url}${sep}pgbouncer=true&connection_limit=1`;
    }
  }
  process.env.DATABASE_URL = url;
}

if (process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DIRECT_URL.trim().replace(/^["']|["']$/g, "");
}

const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
