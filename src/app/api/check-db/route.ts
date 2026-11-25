import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 1. Tes koneksi query raw
    await prisma.$queryRaw`SELECT 1`;

    // 2. Pastikan akun admin ada
    let admin = await prisma.user.findFirst({
      where: { username: { equals: "admin", mode: "insensitive" } },
    });
    let adminCreated = false;
    if (!admin) {
      const adminPassword = await bcrypt.hash("admin123", 10);
      admin = await prisma.user.create({
        data: {
          username: "admin",
          password: adminPassword,
          name: "Administrator",
          role: "admin",
        },
      });
      adminCreated = true;
    }

    // 3. Pastikan akun warga ada
    let warga = await prisma.user.findFirst({
      where: { username: { equals: "warga", mode: "insensitive" } },
    });
    let wargaCreated = false;
    if (!warga) {
      const wargaPassword = await bcrypt.hash("warga123", 10);
      warga = await prisma.user.create({
        data: {
          username: "warga",
          password: wargaPassword,
          name: "Warga RT 04",
          role: "warga",
        },
      });
      wargaCreated = true;
    }

    const allUsers = await prisma.user.findMany({
      select: { id: true, username: true, role: true, name: true },
    });

    return NextResponse.json({
      status: "connected",
      database: "Supabase PostgreSQL",
      usersCount: allUsers.length,
      users: allUsers,
      adminCreated,
      wargaCreated,
      defaultLogin: {
        admin: "admin / admin123",
        warga: "warga / warga123",
      },
    });
  } catch (error: any) {
    console.error("Check DB Error:", error);
    return NextResponse.json(
      {
        status: "error",
        message: error.message,
        code: error.code,
        meta: error.meta,
        tip: "Periksa DATABASE_URL & DIRECT_URL di Vercel apakah password database Supabase sudah benar.",
      },
      { status: 500 }
    );
  }
}

