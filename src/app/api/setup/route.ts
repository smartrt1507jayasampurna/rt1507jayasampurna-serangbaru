import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const adminExists = await prisma.user.findUnique({ where: { username: "admin" } });
    if (!adminExists) {
      await prisma.user.create({
        data: {
          username: "admin",
          password: await bcrypt.hash("admin123", 10),
          name: "Administrator RT",
          role: "admin",
        },
      });
    }
    const wargaExists = await prisma.user.findUnique({ where: { username: "warga" } });
    if (!wargaExists) {
      await prisma.user.create({
        data: {
          username: "warga",
          password: await bcrypt.hash("warga123", 10),
          name: "Warga RT 04",
          role: "warga",
        },
      });
    }
    return NextResponse.json({ message: "Setup berhasil! Akun default telah dibuat.", ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
