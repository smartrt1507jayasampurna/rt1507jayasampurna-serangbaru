import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logSessionActivity } from "@/lib/activity-log";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: any }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat mengubah barang inventaris" }, { status: 403 });
  }
  const { id } = await params;

  const formData = await req.formData();
  const nama = formData.get("nama") as string;
  const jumlah = parseInt(formData.get("jumlah") as string);
  const foto = formData.get("foto") as File | null;
  const existingFotoUrl = formData.get("fotoUrl") as string | null;

  let fotoUrl: string | null = existingFotoUrl;

  if (foto && foto.size > 0) {
    const bytes = await foto.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const mimeType = foto.type || "image/png";
    fotoUrl = `data:${mimeType};base64,${base64}`;
  }

  const item = await prisma.inventaris.update({ where: { id }, data: { nama, jumlah, fotoUrl } });
  await logSessionActivity(session, {
    action: "UPDATE_INVENTARIS",
    module: "Inventaris",
    description: `Memperbarui barang inventaris: ${item.nama} (${item.jumlah} unit)`,
  });
  return NextResponse.json(item);
}

export async function DELETE(_req: NextRequest, { params }: { params: any }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menghapus barang inventaris" }, { status: 403 });
  }
  const { id } = await params;
  const deleted = await prisma.inventaris.delete({ where: { id } });
  await logSessionActivity(session, {
    action: "DELETE_INVENTARIS",
    module: "Inventaris",
    description: `Menghapus barang inventaris: ${deleted.nama}`,
  });
  return NextResponse.json({ ok: true });
}
