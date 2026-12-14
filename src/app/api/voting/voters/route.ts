import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logSessionActivity } from "@/lib/activity-log";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as { role?: string })?.role || "warga";
  const isAdmin = role === "admin";
  const { searchParams } = new URL(req.url);
  const nikQuery = searchParams.get("nik")?.trim();

  try {
    if (nikQuery) {
      const voter = await prisma.votingVoter.findUnique({
        where: { nik: nikQuery },
        select: { id: true, nama: true, hasVoted: true },
      });
      return NextResponse.json(voter || null);
    }

    const voters = await prisma.votingVoter.findMany({
      orderBy: { nama: "asc" },
      select: isAdmin
        ? { id: true, nama: true, nik: true, hasVoted: true }
        : { id: true, nama: true, hasVoted: true },
    });

    return NextResponse.json(
      voters.map((v) => ({
        ...v,
        nik: isAdmin && "nik" in v ? v.nik : "",
      }))
    );
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string })?.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Akses admin diperlukan untuk mendaftarkan pemilih" },
      { status: 403 }
    );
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
    await logSessionActivity(session, {
      action: "CREATE_VOTER",
      module: "E-Voting",
      description: `Mendaftarkan pemilih baru: ${voter.nama}`,
    });
    return NextResponse.json(voter, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
