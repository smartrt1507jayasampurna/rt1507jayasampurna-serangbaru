import path from "path";
import "dotenv/config";

const dbPath = path.resolve(process.cwd(), "prisma/dev.db").replace(/\\/g, "/");
const dbUrl = `file:${dbPath}`;

if (!process.env.DATABASE_URL || process.env.DATABASE_URL === "undefined") {
  process.env.DATABASE_URL = dbUrl;
}

export const DATABASE_URL = process.env.DATABASE_URL;
