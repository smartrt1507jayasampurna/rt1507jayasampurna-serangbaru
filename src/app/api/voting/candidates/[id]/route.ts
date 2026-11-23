import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Akses admin diperlukan untuk mengedit kandidat" },
        { status: 403 }
      );
    }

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
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: "Ukuran foto maksimal 5MB" }, { status: 400 });
      }
      const mimeType = file.type || "image/png";
      if (!mimeType.startsWith("image/")) {
        return NextResponse.json({ error: "File foto harus berformat gambar" }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = buffer.toString("base64");
      fotoUrl = `data:${mimeType};base64,${base64}`;
    }

    const candidate = await prisma.votingCandidate.update({
      where: { id },
      data: {
        noUrut: Number(noUrut),
        nama,
        visi: visi || "",
        misi: misi || "",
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
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Akses admin diperlukan untuk menghapus kandidat" },
        { status: 403 }
      );
    }

    const { id } = await params;
    await prisma.votingCandidate.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
