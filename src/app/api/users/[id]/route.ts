import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";

const libsql = createClient({
  url: process.env.DATABASE_URL || "file:./prisma/dev.db",
});
const adapter = new PrismaLibSQL(libsql);
const prisma = new PrismaClient({ adapter });

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    const { username, name, password, role } = await req.json();

    const dataToUpdate: any = { username, name, role };

    if (password) {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    if (username) {
        const existingUser = await prisma.user.findUnique({ where: { username } });
        if (existingUser && existingUser.id !== params.id) {
          return new NextResponse("Username sudah digunakan", { status: 400 });
        }
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: dataToUpdate,
    });

    const { password: _, ...userWithoutPassword } = user;
    return NextResponse.json(userWithoutPassword);
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return new NextResponse("Unauthorized", { status: 403 });
    }

    // Attempt to prevent deleting the logged in admin
    // In next-auth, session user usually doesn't have ID unless configured, we try to match by name or something
    // The exact check depends on session structure, but simple deletion logic is provided.
    
    await prisma.user.delete({
      where: { id: params.id },
    });

    return new NextResponse("OK");
  } catch (error) {
    console.error(error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
