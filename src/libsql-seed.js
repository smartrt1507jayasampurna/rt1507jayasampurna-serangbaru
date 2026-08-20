const { createClient } = require("@libsql/client");
const bcrypt = require("bcryptjs");

async function main() {
  const client = createClient({
    url: "file:D:\\projek\\smart-rt-nextjs\\dev.db",
  });

  const adminPassword = await bcrypt.hash("admin123", 10);
  const wargaPassword = await bcrypt.hash("warga123", 10);

  console.log("Inserting admin...");
  await client.execute({
    sql: "INSERT OR REPLACE INTO User (id, username, password, name, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
    args: ["admin-id", "admin", adminPassword, "Administrator", "admin", new Date().toISOString()],
  });

  console.log("Inserting warga...");
  await client.execute({
    sql: "INSERT OR REPLACE INTO User (id, username, password, name, role, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
    args: ["warga-id", "warga", wargaPassword, "Warga RT 04", "warga", new Date().toISOString()],
  });

  console.log("Database seeded successfully via libSQL!");
}

main().catch(console.error);
