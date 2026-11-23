import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Forbidden in production" }, { status: 403 });
  }

  try {
    // Only create accounts if they do not exist; never reset passwords of existing accounts
    const existingAdmin = await prisma.user.findUnique({ where: { username: "admin" } });
    if (!existingAdmin) {
      const adminPassword = await bcrypt.hash("admin123", 10);
      await prisma.user.create({
        data: {
          username: "admin",
          password: adminPassword,
          name: "Administrator",
          role: "admin",
        },
      });
    }

    const existingWarga = await prisma.user.findUnique({ where: { username: "warga" } });
    if (!existingWarga) {
      const wargaPassword = await bcrypt.hash("warga123", 10);
      await prisma.user.create({
        data: {
          username: "warga",
          password: wargaPassword,
          name: "Warga RT 04",
          role: "warga",
        },
      });
    }

    return NextResponse.json({
      message: "Database initialized safely (existing accounts preserved).",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
