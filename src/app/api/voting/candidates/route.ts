import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const candidates = await prisma.votingCandidate.findMany({
      orderBy: { noUrut: "asc" },
    });
    return NextResponse.json(candidates);
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const noUrut = formData.get("noUrut") as string;
    const nama = formData.get("nama") as string;
    const visi = formData.get("visi") as string;
    const misi = formData.get("misi") as string;
    const file = formData.get("foto") as File | null;

    let fotoUrl = null;
    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = buffer.toString("base64");
      const mimeType = file.type || "image/png";
      fotoUrl = `data:${mimeType};base64,${base64}`;
    }

    const candidate = await prisma.votingCandidate.create({
      data: {
        noUrut: Number(noUrut),
        nama,
        visi,
        misi,
        fotoUrl,
        votes: 0,
      },
    });
    return NextResponse.json(candidate, { status: 201 });
  } catch (error) {
    console.error("POST Voting Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
