"use client";

import { useState, useMemo, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import {
  History,
  Search,
  RefreshCw,
  LogIn,
  Activity,
  Trash2,
  UserCheck,
  Clock,
} from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import { useIdentity } from "@/lib/useIdentity";

const emptySubscribe = () => () => {};

export interface ActivityLogItem {
  id: string;
  userId: string;
  username: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  description: string;
  createdAt: string;
}

const ROLE_BADGE: Record<string, string> = {
  admin: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  bendahara: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  sekretaris: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  warga: "bg-blue-500/20 text-blue-300 border-blue-500/30",
};

const ACTION_BADGE = (action: string) => {
  if (action === "LOGIN") return "bg-indigo-500/20 text-indigo-300 border-indigo-500/30";
  if (action.startsWith("DELETE")) return "bg-rose-500/20 text-rose-300 border-rose-500/30";
  if (action.startsWith("CREATE") || action.startsWith("VOTE")) return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
  return "bg-amber-500/20 text-amber-300 border-amber-500/30";
};

export default function ActivityLogView({
  initialLogs,
}: {
  initialLogs: ActivityLogItem[];
}) {
  const identity = useIdentity();
  const [logs, setLogs] = useState<ActivityLogItem[]>(initialLogs);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("SEMUA");
  const [typeFilter, setTypeFilter] = useState<"SEMUA" | "LOGIN" | "AKSI">("SEMUA");
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const refreshLogs = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/logs?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        setLogs(await res.json());
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleClear = async () => {
    if (!confirm("Yakin ingin menghapus seluruh riwayat log aktivitas?")) return;
    try {
      const res = await fetch("/api/logs", { method: "DELETE" });
      if (res.ok) setLogs([]);
    } catch {
      alert("Gagal membersihkan log");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (roleFilter !== "SEMUA" && log.userRole !== roleFilter) return false;
      if (typeFilter === "LOGIN" && log.action !== "LOGIN") return false;
      if (typeFilter === "AKSI" && log.action === "LOGIN") return false;
      if (!q) return true;
      return (
        log.userName.toLowerCase().includes(q) ||
        log.username.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q)
      );
    });
  }, [logs, search, roleFilter, typeFilter]);

  const stats = useMemo(() => {
    const totalLogins = logs.filter((l) => l.action === "LOGIN").length;
    const totalActions = logs.filter((l) => l.action !== "LOGIN").length;
    const lastLogin = logs.find((l) => l.action === "LOGIN");
    return { total: logs.length, totalLogins, totalActions, lastLogin };
  }, [logs]);

  if (!mounted) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2.5">
            <History className="w-6 h-6 text-indigo-500" /> Log Aktivitas Sistem
          </h2>
          <p className="text-white/60 text-sm mt-1">
            Pantau riwayat login pengguna dan seluruh aktivitas perubahan data di {identity.app_title} ({identity.rt_name})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshLogs}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-md transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          {logs.length > 0 && (
            <button
              onClick={handleClear}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold shadow-md transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>Bersihkan Log</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-indigo-500/20 text-indigo-400">
            <LogIn className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-white/60 font-semibold uppercase">Total Login Tercatat</p>
            <p className="text-2xl font-black mt-0.5">{stats.totalLogins}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-white/60 font-semibold uppercase">Aktivitas Operasi Data</p>
            <p className="text-2xl font-black mt-0.5">{stats.totalActions}</p>
          </div>
        </GlassCard>

        <GlassCard className="p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-blue-500/20 text-blue-400">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/60 font-semibold uppercase">Login Terakhir</p>
            <p className="text-sm font-bold truncate mt-0.5">
              {stats.lastLogin ? `${stats.lastLogin.userName} (${stats.lastLogin.userRole})` : "Belum ada"}
            </p>
          </div>
        </GlassCard>
      </div>

      {/* Filter & Search Bar */}
      <GlassCard className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Cari nama user, username, modul, atau aktivitas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="glass-input w-full pl-12 pr-4 py-3 text-sm"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="glass-input px-4 py-3 text-sm"
          >
            <option value="SEMUA">Semua Role</option>
            <option value="admin">Admin</option>
            <option value="bendahara">Bendahara</option>
            <option value="sekretaris">Sekretaris</option>
            <option value="warga">Warga</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "SEMUA" | "LOGIN" | "AKSI")}
            className="glass-input px-4 py-3 text-sm"
          >
            <option value="SEMUA">Semua Aktivitas</option>
            <option value="LOGIN">Hanya Login</option>
            <option value="AKSI">Hanya Aksi Data</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase text-white/50 border-b border-white/10">
                <th className="text-left py-3 px-2">Waktu</th>
                <th className="text-left py-3 px-2">Pengguna</th>
                <th className="text-left py-3 px-2">Role</th>
                <th className="text-left py-3 px-2">Modul</th>
                <th className="text-left py-3 px-2">Aksi</th>
                <th className="text-left py-3 px-2">Keterangan Aktivitas</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-white/40">
                    Belum ada catatan log aktivitas yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 px-2 whitespace-nowrap text-xs text-white/60">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 opacity-60" />
                        {new Date(log.createdAt).toLocaleString("id-ID", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-bold">{log.userName || "-"}</p>
                      {log.username && <p className="text-[11px] text-white/50">@{log.username}</p>}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          ROLE_BADGE[log.userRole] || ROLE_BADGE.warga
                        }`}
                      >
                        {log.userRole}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-medium">{log.module}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${ACTION_BADGE(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-xs text-white/80 max-w-md">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </motion.div>
  );
}
