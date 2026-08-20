import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const adminPassword = await bcrypt.hash("admin123", 10);
    const wargaPassword = await bcrypt.hash("warga123", 10);

    const path = require("path");
    const dbPath = path.resolve(process.cwd(), "dev.db");
    console.log("Init API using DB at:", dbPath);

    await prisma.user.upsert({
      where: { username: "admin" },
      update: { password: adminPassword },
      create: {
        username: "admin",
        password: adminPassword,
        name: "Administrator",
        role: "admin",
      },
    });

    await prisma.user.upsert({
      where: { username: "warga" },
      update: { 
        password: wargaPassword,
        name: "Warga RT 04"
      },
      create: {
        username: "warga",
        password: wargaPassword,
        name: "Warga RT 04",
        role: "warga",
      },
    });

    return NextResponse.json({ message: "Database initialized successfully!" });
  } catch (error: any) {
    const fs = require("fs");
    fs.appendFileSync("init-error.log", `${new Date().toISOString()}: ${error.message}\n${error.stack}\n\n`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
