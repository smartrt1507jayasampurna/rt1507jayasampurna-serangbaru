import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Akses admin diperlukan untuk mendaftarkan pemilih" }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (!body.nama || !body.nik) {
      return NextResponse.json({ error: "Nama dan NIK wajib diisi" }, { status: 400 });
    }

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
