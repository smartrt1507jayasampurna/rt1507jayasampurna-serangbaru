const { createClient } = require("@libsql/client");
const path = require("path");

const dbPath = path.resolve(__dirname, "../prisma/dev.db").replace(/\\/g, "/");
const dbUrl = `file:${dbPath}`;

console.log("Testing LibSQL with URL:", dbUrl);

const client = createClient({ url: dbUrl });

async function test() {
  try {
    const res = await client.execute("SELECT COUNT(*) as count FROM Warga");
    console.log("SUCCESS! Count:", res.rows[0].count);
    process.exit(0);
  } catch (err) {
    console.error("FAILURE:", err.message);
    process.exit(1);
  }
}

test();
