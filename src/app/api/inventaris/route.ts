import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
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
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData();
  const nama = formData.get("nama") as string;
  const jumlah = parseInt(formData.get("jumlah") as string);
  const foto = formData.get("foto") as File | null;

  let fotoUrl: string | null = null;

  if (foto && foto.size > 0) {
    const bytes = await foto.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const filename = `${Date.now()}-${foto.name.replace(/\s/g, "_")}`;
    await writeFile(path.join(uploadDir, filename), buffer);
    fotoUrl = `/uploads/${filename}`;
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
