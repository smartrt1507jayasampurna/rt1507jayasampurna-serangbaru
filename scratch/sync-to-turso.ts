import { createClient } from "@libsql/client";
import path from "path";

async function main() {
  const localDbUrl = `file:${path.resolve(__dirname, "../prisma/dev.db")}`;
  const tursoUrl = "libsql://smart-rt-db-naureen.aws-ap-northeast-1.turso.io";
  const tursoToken = "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3NzkzNTgxMjMsImlkIjoiMDE5ZTQ1YzgtOGUwMS03MGFjLTk2NmItMjk3ZTVlY2ZhZTI5IiwicmlkIjoiZDAwZDYwM2QtZWJhYi00MDg3LTliYzAtMTNhNjkyMTI4YThkIn0.mjWy9T1QCtGp92lXQCBoB8I_zkP1EH-qmdNXK5JJfKymXvT__GsswxR8xcnZJXwOvMTGzlf3ASdGjzJogG59DQ";

  console.log("Connecting to local SQLite database...");
  const localClient = createClient({ url: localDbUrl });

  console.log("Connecting to remote Turso database...");
  const tursoClient = createClient({ url: tursoUrl, authToken: tursoToken });

  try {
    // 1. Get all table definitions
    const tablesResult = await localClient.execute(
      "SELECT sql, name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_%'"
    );

    // 2. Get all index definitions
    const indexesResult = await localClient.execute(
      "SELECT sql, name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_%' AND sql IS NOT NULL"
    );

    console.log(`Found ${tablesResult.rows.length} tables and ${indexesResult.rows.length} indexes in local database.`);

    // 3. Run queries on Turso
    console.log("\n--- Creating Tables on Turso ---");
    for (const row of tablesResult.rows) {
      const sql = row.sql as string;
      const name = row.name as string;
      console.log(`Creating table: ${name}...`);
      try {
        // Drop table if exists to ensure clean slate
        await tursoClient.execute(`DROP TABLE IF EXISTS "${name}"`);
        await tursoClient.execute(sql);
        console.log(`✔ Table "${name}" created successfully!`);
      } catch (err: any) {
        console.error(`❌ Failed to create table "${name}":`, err.message);
      }
    }

    console.log("\n--- Creating Indexes on Turso ---");
    for (const row of indexesResult.rows) {
      const sql = row.sql as string;
      const name = row.name as string;
      console.log(`Creating index: ${name}...`);
      try {
        await tursoClient.execute(sql);
        console.log(`✔ Index "${name}" created successfully!`);
      } catch (err: any) {
        console.error(`❌ Failed to create index "${name}":`, err.message);
      }
    }

    console.log("\n🎉 Turso database schema synchronization completed successfully!");
  } catch (error: any) {
    console.error("Migration error:", error);
  } finally {
    localClient.close();
    tursoClient.close();
  }
}

main();
