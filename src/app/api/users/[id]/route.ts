import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { logSessionActivity } from "@/lib/activity-log";

const ALLOWED_ROLES = ["warga", "admin", "bendahara", "sekretaris"];

export async function PUT(req: NextRequest, { params }: { params: any }) {
  const { id } = await params;
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { username, name, password, role } = await req.json();
    const safeRole = ALLOWED_ROLES.includes(role) ? role : "warga";

    const dataToUpdate: any = { username, name, role: safeRole };

    if (password) {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    if (username) {
        const existingUser = await prisma.user.findUnique({ where: { username } });
        if (existingUser && existingUser.id !== id) {
          return new NextResponse("Username sudah digunakan", { status: 400 });
        }
    }

    const user = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
    });

    await logSessionActivity(session, {
      action: "UPDATE_USER",
      module: "Manajemen User",
      description: `Memperbarui akun ${user.name} (@${user.username}) - role: ${user.role}`,
    });

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json(userWithoutPassword);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: any }) {
  const { id } = await params;
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const deleted = await prisma.user.delete({
      where: { id },
    });

    await logSessionActivity(session, {
      action: "DELETE_USER",
      module: "Manajemen User",
      description: `Menghapus akun ${deleted.name} (@${deleted.username})`,
    });

    return new NextResponse("OK");
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
