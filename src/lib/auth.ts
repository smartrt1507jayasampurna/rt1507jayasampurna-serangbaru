import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ensureTablesExist } from "@/lib/auto-migrate";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        const rawUsername = credentials.username.trim();
        const rawPassword = credentials.password;

        try {
          // Otomatis pastikan semua tabel sudah terbentuk di Supabase jika belum ada
          try {
            await ensureTablesExist();
          } catch (migrateErr) {
            console.error("Auto-migration during auth warning:", migrateErr);
          }

          // Cari user secara case-insensitive
          let user = await prisma.user.findFirst({
            where: {
              username: {
                equals: rawUsername,
                mode: "insensitive",
              },
            },
          });

          // Jika user belum ada dan mencoba login sebagai admin / warga, otomatis buat akun
          if (!user && rawUsername.toLowerCase() === "admin") {
            const hashedPassword = await bcrypt.hash("admin123", 10);
            user = await prisma.user.create({
              data: {
                username: "admin",
                password: hashedPassword,
                name: "Administrator",
                role: "admin",
              },
            });
          } else if (!user && rawUsername.toLowerCase() === "warga") {
            const hashedPassword = await bcrypt.hash("warga123", 10);
            user = await prisma.user.create({
              data: {
                username: "warga",
                password: hashedPassword,
                name: "Warga RT 04",
                role: "warga",
              },
            });
          }

          if (!user) {
            console.log("User not found:", rawUsername);
            return null;
          }

          const passwordMatch = await bcrypt.compare(
            rawPassword,
            user.password
          );

          if (!passwordMatch) {
            console.log("Password mismatch for:", rawUsername);
            return null;
          }

          return {
            id: user.id,
            name: user.name,
            email: user.username,
            role: user.role,
          };
        } catch (error: any) {
          console.error("Auth DB Error:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role as string;
        (session.user as any).id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET || "smart-rt-super-secret-key-2024",
};
