const { createClient } = require("@libsql/client");
const path = require("path");

async function main() {
  const dbUrl = "file:" + path.resolve(__dirname, "..", "prisma/dev.db");
  const client = createClient({ url: dbUrl });

  try {
    const rs = await client.execute("SELECT * FROM VotingCandidate");
    console.log("Voting Candidates:", rs.rows);
  } catch (error) {
    console.error("LibSQL Error:", error);
  }
}

main();
