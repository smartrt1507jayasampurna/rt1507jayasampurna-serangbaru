import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { logSessionActivity } from "@/lib/activity-log";

const ALLOWED_ROLES = ["warga", "admin", "bendahara", "sekretaris"];

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { username, name, password, role } = await req.json();

    if (!username || !name || !password) {
      return new NextResponse("Missing fields", { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { username } });
    if (existingUser) {
      return new NextResponse("Username sudah digunakan", { status: 400 });
    }

    const safeRole = ALLOWED_ROLES.includes(role) ? role : "warga";
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        name,
        role: safeRole,
        password: hashedPassword,
      },
    });

    await logSessionActivity(session, {
      action: "CREATE_USER",
      module: "Manajemen User",
      description: `Menambahkan akun user ${name} (@${username}) dengan role ${safeRole}`,
    });

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json(userWithoutPassword);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
