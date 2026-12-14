import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { createClient } from "@libsql/client";
import path from "path";
import { logActivity } from "./activity-log";

const dbUrl = process.env.TURSO_DATABASE_URL || `file:///${path.resolve(process.cwd(), "prisma/dev.db").replace(/\\/g, "/")}`;

// Direct libSQL client for authentication to bypass Prisma issues
const libsql = createClient({
  url: dbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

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

          const res = await libsql.execute({
            sql: "SELECT * FROM User WHERE LOWER(username) = LOWER(?)",
            args: [credentials.username.trim()],
          });

          const user = res.rows[0];
          
          if (!user) {
            console.log("User not found:", credentials.username);
            return null;
          }

          const passwordMatch = await bcrypt.compare(
            credentials.password,
            user.password as string
          );

          if (!passwordMatch) {
            console.log("Password mismatch for:", credentials.username);
            return null;
          }

          await logActivity({
            userId: user.id as string,
            username: user.username as string,
            userName: user.name as string,
            userRole: (user.role as string) || "warga",
            action: "LOGIN",
            module: "Autentikasi",
            description: `${user.name} (${user.username}) login sebagai ${(user.role as string) || "warga"}`,
          });

          return {
            id: user.id as string,
            name: user.name as string,
            email: user.username as string,
            role: user.role as string,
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
  secret: process.env.NEXTAUTH_SECRET || "smart-rt-super-secret-key-2024",
};
