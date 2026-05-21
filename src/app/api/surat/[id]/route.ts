import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  const role = (session.user as any).role;
  if (role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const surat = await prisma.suratRequest.update({
    where: { id },
    data: { 
      noSurat: body.noSurat, 
      status: body.status || "Di Setujui" 
    },
  });
  
  revalidatePath("/dashboard/surat/dokumentasi");
  revalidatePath("/dashboard");
  return NextResponse.json(surat);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const role = (session.user as any).role;
  const userId = (session.user as any).id;

  const surat = await prisma.suratRequest.findUnique({ where: { id } });
  if (!surat) return NextResponse.json({ error: "Not Found" }, { status: 404 });

  // Only admin or owner can delete
  if (role !== "admin" && surat.userId !== userId && surat.pemohon !== (session.user as any).name) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.suratRequest.delete({ where: { id } });
  revalidatePath("/dashboard/surat/dokumentasi");
  revalidatePath("/dashboard");
  return NextResponse.json({ success: true });
}
