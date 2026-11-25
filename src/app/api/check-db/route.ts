import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const allUsers = await prisma.user.findMany({
      select: { id: true, username: true, role: true, name: true },
    });

    return NextResponse.json({
      status: "connected",
      database: "Supabase PostgreSQL",
      message: "Koneksi database sukses dan tabel User sudah siap!",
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
        status: "table_not_found_or_error",
        message: error.message,
        tip: "Silakan salin skrip SQL dan jalankan di SQL Editor Supabase sekali saja.",
      },
      { status: 500 }
    );
  }
}
