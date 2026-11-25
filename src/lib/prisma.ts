import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";
import path from "path";

const dbUrl = process.env.TURSO_DATABASE_URL || `file:///${path.resolve(process.cwd(), "prisma/dev.db").replace(/\\/g, "/")}`;

// Fail-safe to prevent Prisma Client from throwing "URL_INVALID: The URL 'undefined' is not in a valid format"
// when DATABASE_URL is not set in environment variables (e.g. on Vercel).
// Even when using driver adapters, Prisma Client constructor still checks this environment variable.
if (!process.env.DATABASE_URL || process.env.DATABASE_URL === "undefined") {
  process.env.DATABASE_URL = dbUrl.startsWith("file:") ? dbUrl : "file:dummy.db";
}

const libsql = createClient({
  url: dbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const adapter = new PrismaLibSQL(libsql);

const globalForPrisma = global as unknown as { prisma: PrismaClient | undefined };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  adapter: adapter,
  log: ["query", "error", "warn"],
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
