import { NextResponse } from "next/server";
import { createClient } from "@libsql/client";
import path from "path";

const libsql = createClient({
  url: "file:" + path.resolve(process.cwd(), "prisma/dev.db"),
});

export async function GET() {
  try {
    const res = await libsql.execute("SELECT * FROM VotingLog ORDER BY createdAt DESC");
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
