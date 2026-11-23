import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Akses admin diperlukan untuk menambah kandidat" },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const noUrut = formData.get("noUrut") as string;
    const nama = formData.get("nama") as string;
    const visi = formData.get("visi") as string;
    const misi = formData.get("misi") as string;
    const file = formData.get("foto") as File | null;

    if (!noUrut || !nama) {
      return NextResponse.json({ error: "Nomor urut dan nama wajib diisi" }, { status: 400 });
    }

    let fotoUrl = null;
    if (file && file.size > 0) {
      // Validate photo size (max 5MB)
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

    const candidate = await prisma.votingCandidate.create({
      data: {
        noUrut: Number(noUrut),
        nama,
        visi: visi || "",
        misi: misi || "",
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
