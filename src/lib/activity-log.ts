import { createClient } from "@libsql/client";
import path from "path";

const dbUrl =
  process.env.TURSO_DATABASE_URL ||
  `file:///${path.resolve(process.cwd(), "prisma/dev.db").replace(/\\/g, "/")}`;

const libsql = createClient({
  url: dbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

let tableEnsured = false;

export async function ensureActivityLogTable() {
  if (tableEnsured) return;
  try {
    await libsql.execute(`
      CREATE TABLE IF NOT EXISTS "ActivityLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT NOT NULL DEFAULT '',
        "username" TEXT NOT NULL DEFAULT '',
        "displayName" TEXT NOT NULL DEFAULT '',
        "userRole" TEXT NOT NULL DEFAULT 'warga',
        "action" TEXT NOT NULL,
        "module" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    tableEnsured = true;
  } catch (err) {
    console.error("Failed ensuring ActivityLog table:", err);
  }
}

export interface ActivityLogInput {
  userId?: string | null;
  username?: string | null;
  userName?: string | null;
  userRole?: string | null;
  action: string;
  module: string;
  description: string;
}

export async function logActivity(input: ActivityLogInput) {
  try {
    await ensureActivityLogTable();
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `log_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    await libsql.execute({
      sql: `INSERT INTO "ActivityLog" ("id", "userId", "username", "displayName", "userRole", "action", "module", "description", "createdAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        input.userId || "",
        input.username || "",
        input.userName || "Pengguna",
        input.userRole || "warga",
        input.action,
        input.module,
        input.description,
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error("ActivityLog insert error:", err);
  }
}

export interface SessionLike {
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    role?: string;
  };
}

export async function logSessionActivity(
  session: SessionLike | null | undefined,
  opts: { action: string; module: string; description: string }
) {
  if (!session?.user) return;
  const u = session.user as { id?: string; name?: string | null; email?: string | null; role?: string };
  await logActivity({
    userId: u.id || "",
    username: u.email || u.name || "",
    userName: u.name || "Pengguna",
    userRole: u.role || "warga",
    action: opts.action,
    module: opts.module,
    description: opts.description,
  });
}

export async function getActivityLogs(limit = 300) {
  await ensureActivityLogTable();
  const res = await libsql.execute({
    sql: `SELECT "id", "userId", "username", "displayName", "userRole", "action", "module", "description", "createdAt" FROM "ActivityLog" ORDER BY "createdAt" DESC LIMIT ?`,
    args: [limit],
  });
  return res.rows.map((r) => ({
    id: String(r.id),
    userId: String(r.userId || ""),
    username: String(r.username || ""),
    userName: String(r.displayName || ""),
    userRole: String(r.userRole || "warga"),
    action: String(r.action || ""),
    module: String(r.module || ""),
    description: String(r.description || ""),
    createdAt: r.createdAt ? new Date(String(r.createdAt)).toISOString() : new Date().toISOString(),
  }));
}

export async function clearActivityLogs() {
  await ensureActivityLogTable();
  await libsql.execute(`DELETE FROM "ActivityLog"`);
}
