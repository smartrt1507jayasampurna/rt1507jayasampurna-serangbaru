import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const inventaris = await prisma.inventaris.findMany({
    orderBy: { nama: "asc" }
  });
  return NextResponse.json(inventaris);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menambah barang inventaris" }, { status: 403 });
  }

  const formData = await req.formData();
  const nama = formData.get("nama") as string;
  const jumlah = parseInt(formData.get("jumlah") as string);
  const foto = formData.get("foto") as File | null;

  let fotoUrl: string | null = null;

  if (foto && foto.size > 0) {
    const bytes = await foto.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const mimeType = foto.type || "image/png";
    fotoUrl = `data:${mimeType};base64,${base64}`;
  }

  const inventaris = await prisma.inventaris.create({
    data: {
      nama,
      jumlah,
      fotoUrl
    }
  });

  return NextResponse.json(inventaris);
}
