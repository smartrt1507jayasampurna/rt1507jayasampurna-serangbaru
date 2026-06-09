import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const formData = await req.formData();
    const noUrut = formData.get("noUrut") as string;
    const nama = formData.get("nama") as string;
    const visi = formData.get("visi") as string;
    const misi = formData.get("misi") as string;
    const file = formData.get("foto") as File | null;
    const existingFotoUrl = formData.get("fotoUrl") as string | null;

    let fotoUrl = existingFotoUrl;
    if (file && file.size > 0) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = buffer.toString("base64");
      const mimeType = file.type || "image/png";
      fotoUrl = `data:${mimeType};base64,${base64}`;
    }

    const candidate = await prisma.votingCandidate.update({
      where: { id },
      data: {
        noUrut: Number(noUrut),
        nama,
        visi,
        misi,
        fotoUrl,
      },
    });
    return NextResponse.json(candidate);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.votingCandidate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
