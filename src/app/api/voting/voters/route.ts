import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@libsql/client";
import path from "path";
import { prisma } from "@/lib/prisma";

const libsql = createClient({
  url: "file:" + path.resolve(process.cwd(), "prisma/dev.db"),
});

export async function GET() {
  try {
    const res = await libsql.execute("SELECT * FROM VotingVoter ORDER BY nama ASC");
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const voter = await prisma.votingVoter.create({
      data: {
        nama: body.nama,
        nik: body.nik,
        hasVoted: false,
      },
    });
    return NextResponse.json(voter, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
