import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const voters = await prisma.votingVoter.findMany({
      orderBy: { nama: "asc" },
    });
    return NextResponse.json(voters);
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
