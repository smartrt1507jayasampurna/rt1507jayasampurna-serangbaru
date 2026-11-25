import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.username || !credentials?.password) return null;

          // Auto-seed default accounts on brand new database
          const count = await prisma.user.count();
          if (count === 0) {
            const adminPassword = await bcrypt.hash("admin123", 10);
            const wargaPassword = await bcrypt.hash("warga123", 10);
            await prisma.user.createMany({
              data: [
                {
                  username: "admin",
                  password: adminPassword,
                  name: "Administrator",
                  role: "admin",
                },
                {
                  username: "warga",
                  password: wargaPassword,
                  name: "Warga",
                  role: "warga",
                },
              ],
            });
          }

          const user = await prisma.user.findUnique({
            where: { username: credentials.username },
          });

          if (!user) {
            console.log("User not found:", credentials.username);
            return null;
          }

          const passwordMatch = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!passwordMatch) {
            console.log("Password mismatch for:", credentials.username);
            return null;
          }

          return {
            id: user.id,
            name: user.name,
            email: user.username,
            role: user.role,
          };
        } catch (error: any) {
          console.error("Auth error:", error.message);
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
  secret: process.env.NEXTAUTH_SECRET,
};
