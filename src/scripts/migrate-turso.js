const { createClient } = require("@libsql/client");
const fs = require("fs");
const path = require("path");

// Simple .env parser
const envPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const idx = trimmed.indexOf("=");
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  }
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    console.log("No Turso URL configured. Skipping.");
    return;
  }

  console.log("Connecting to Turso:", url);
  const client = createClient({ url, authToken });

  await client.execute(`
    CREATE TABLE IF NOT EXISTS PanicAlert (
      id TEXT PRIMARY KEY,
      namaPelapor TEXT NOT NULL,
      noHp TEXT,
      lokasi TEXT NOT NULL,
      kategori TEXT NOT NULL DEFAULT 'Keamanan',
      keterangan TEXT,
      gpsCoords TEXT,
      status TEXT NOT NULL DEFAULT 'AKTIF',
      ditanganiOleh TEXT,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS AppSetting (
      id TEXT PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS CCTVCamera (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      streamUrl TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'hls',
      status TEXT NOT NULL DEFAULT 'ONLINE',
      isDemo INTEGER NOT NULL DEFAULT 0,
      orderIndex INTEGER NOT NULL DEFAULT 0,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try {
    await client.execute(`ALTER TABLE KasRT ADD COLUMN buktiFoto TEXT;`);
    console.log("Added buktiFoto column to KasRT");
  } catch (e) {
    console.log("buktiFoto column might already exist in KasRT:", e.message);
  }

  console.log("Turso tables PanicAlert, AppSetting, and CCTVCamera verified/created successfully!");
}

main().catch(console.error);
