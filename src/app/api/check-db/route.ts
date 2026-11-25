import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureTablesExist } from "@/lib/auto-migrate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Otomatis pastikan semua tabel sudah terbentuk di Supabase
    await ensureTablesExist();

    const allUsers = await prisma.user.findMany({
      select: { id: true, username: true, role: true, name: true },
    });

    return NextResponse.json({
      status: "connected",
      database: "Supabase PostgreSQL",
      message: "Tabel dan akun default siap digunakan!",
      usersCount: allUsers.length,
      users: allUsers,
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
      },
      { status: 500 }
    );
  }
}
