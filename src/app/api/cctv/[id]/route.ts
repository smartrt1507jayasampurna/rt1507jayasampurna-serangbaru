import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: any }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat mengubah CCTV" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { name, location, streamUrl, type, status } = body;

    const updated = await prisma.cCTVCamera.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(location !== undefined && { location }),
        ...(streamUrl && { streamUrl }),
        ...(type && { type }),
        ...(status && { status }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT CCTV Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: any }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menghapus CCTV" }, { status: 403 });
    }

    const { id } = await params;
    await prisma.cCTVCamera.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE CCTV Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

