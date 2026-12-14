import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { logSessionActivity } from "@/lib/activity-log";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { voterId, candidateId } = body;

    const voter = await prisma.votingVoter.findUnique({ where: { id: voterId } });
    if (!voter) return NextResponse.json({ error: "Pemilih tidak ditemukan" }, { status: 404 });
    if (voter.hasVoted) return NextResponse.json({ error: "Anda sudah memilih" }, { status: 400 });

    // Increment candidate votes & mark voter as voted
    await prisma.votingCandidate.update({
      where: { id: candidateId },
      data: { votes: { increment: 1 } },
    });

    await prisma.votingVoter.update({
      where: { id: voterId },
      data: { hasVoted: true },
    });

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    await prisma.votingLog.create({
      data: {
        timestamp: timeStr,
        message: `${voter.nama} telah memberikan suara.`,
      },
    });

    const session = await getServerSession(authOptions);
    await logSessionActivity(session, {
      action: "VOTE_ELECTION",
      module: "E-Voting",
      description: `${voter.nama} memberikan suara dalam E-Voting RT`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
