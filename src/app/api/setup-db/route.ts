import { NextResponse } from "next/server";
import { ensureTablesExist } from "@/lib/auto-migrate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureTablesExist();
    return NextResponse.json({
      status: "success",
      message: "Seluruh tabel dan akun default berhasil dibuat otomatis di Supabase!",
      credentials: {
        admin: "admin / admin123",
        warga: "warga / warga123",
      },
    });
  } catch (error: any) {
    console.error("Setup DB Error:", error);
    return NextResponse.json(
      {
        status: "error",
        message: error.message,
      },
      { status: 500 }
    );
  }
}
