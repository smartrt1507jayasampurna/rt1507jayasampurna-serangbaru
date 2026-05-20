const { createClient } = require("@libsql/client");

async function main() {
  const client = createClient({
    url: "file:D:\\projek\\smart-rt-nextjs\\prisma\\dev.db",
  });

  const res = await client.execute("SELECT name FROM sqlite_master WHERE type='table'");
  console.log("Tables:", res.rows.map(r => r.name));
}

main().catch(console.error);
