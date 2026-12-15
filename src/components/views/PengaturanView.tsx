"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, Plus, Edit, Trash2, X, Search, MessageSquare, Users, Building2 } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import WhatsAppSettingsCard from "./WhatsAppSettingsCard";
import IdentitySettingsCard from "./IdentitySettingsCard";

interface UserRecord {
  id: string;
  username: string;
  name: string;
  role: string;
  createdAt: string;
}

const emptyForm = { username: "", name: "", password: "", role: "warga" };

export default function PengaturanView({ initialUsers }: { initialUsers: UserRecord[] }) {
  const [users, setUsers] = useState<UserRecord[]>(initialUsers);
  const [activeTab, setActiveTab] = useState<"identity" | "whatsapp" | "users">("identity");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (u: UserRecord) => {
    setEditId(u.id);
    setForm({
      username: u.username,
      name: u.name,
      password: "", // Kosongkan password saat edit, diisi jika ingin diubah
      role: u.role,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.username || !form.name || !form.role) {
      alert("Username, Nama, dan Role harus diisi!");
      return;
    }

    if (!editId && !form.password) {
      alert("Password harus diisi untuk user baru!");
      return;
    }

    setLoading(true);
    try {
      if (editId) {
        const payload: any = { username: form.username, name: form.name, role: form.role };
        if (form.password) payload.password = form.password; // Update password only if provided

        const res = await fetch(`/api/users/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        const updated = await res.json();
        setUsers(users.map(u => (u.id === editId ? updated : u)));
      } else {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error(await res.text());
        const created = await res.json();
        setUsers([created, ...users]);
      }
      setShowModal(false);
      setForm(emptyForm);
    } catch (e: any) {
      console.error(e);
      alert("Gagal menyimpan user: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus user ini?")) return;
    try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      setUsers(users.filter(u => u.id !== id));
    } catch (e: any) {
      console.error(e);
      alert("Gagal menghapus user: " + e.message);
    }
  };

  const filteredUsers = users.filter(
    u =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-400" /> Pengaturan Sistem
          </h2>
          <p className="text-white/60 text-sm mt-1">Kelola pengguna sistem & integrasi WhatsApp</p>
        </div>
        {activeTab === "users" && (
          <button
            onClick={openAdd}
            className="flex items-center gap-3 px-6 py-3 rounded-2xl text-base font-bold text-white transition-all shadow-lg shadow-blue-500/30 self-start sm:self-auto"
            style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
          >
            <Plus className="w-4 h-4" /> Tambah User
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3 flex-wrap">
        <button
          onClick={() => setActiveTab("identity")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === "identity"
              ? "bg-blue-600/30 text-blue-300 border border-blue-500/40 shadow-inner"
              : "text-white/60 hover:text-white hover:bg-white/10"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Identitas RT/RW & Logo
        </button>
        <button
          onClick={() => setActiveTab("whatsapp")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === "whatsapp"
              ? "bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 shadow-inner"
              : "text-white/60 hover:text-white hover:bg-white/10"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Integrasi WhatsApp & Kontak Darurat
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === "users"
              ? "bg-white/20 text-white shadow-inner"
              : "text-white/60 hover:text-white hover:bg-white/10"
          }`}
        >
          <Users className="w-4 h-4" />
          Manajemen User
        </button>
      </div>

      {activeTab === "identity" ? (
        <IdentitySettingsCard />
      ) : activeTab === "whatsapp" ? (
        <WhatsAppSettingsCard />
      ) : (
        <GlassCard>
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              className="glass-input w-full pl-12 pr-6 py-4 rounded-2xl text-base"
              placeholder="Cari nama atau username..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase text-white/50 border-b border-white/10">
                <th className="text-left py-3 px-2">Nama</th>
                <th className="text-left py-3 px-2">Username</th>
                <th className="text-left py-3 px-2">Role</th>
                <th className="text-right py-3 px-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-white/40">
                    Belum ada data user.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => (
                  <tr key={u.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 px-2 font-medium">{u.name}</td>
                    <td className="py-3 px-2 text-white/60">{u.username}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          u.role === "admin"
                            ? "bg-purple-500/20 text-purple-300"
                            : u.role === "bendahara"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : u.role === "sekretaris"
                            ? "bg-sky-500/20 text-sky-300"
                            : "bg-blue-500/20 text-blue-300"
                        }`}
                      >
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="flex gap-1 justify-end">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-1.5 rounded-lg hover:bg-blue-500/20 text-blue-400 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(u.id)}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
      )}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">{editId ? "Edit User" : "Tambah User"}</h3>
                <button onClick={() => setShowModal(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Nama Lengkap</label>
                  <input
                    type="text"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Username</label>
                  <input
                    type="text"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">
                    Password {editId && <span className="text-white/40 text-xs">(Kosongkan jika tidak diubah)</span>}
                  </label>
                  <input
                    type="password"
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    placeholder={editId ? "Biarkan kosong jika tidak diubah" : "Password baru"}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-white/80">Role</label>
                  <select
                    className="glass-input w-full px-5 py-3.5 rounded-2xl text-base"
                    value={form.role}
                    onChange={e => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="warga" className="bg-slate-800">Warga</option>
                    <option value="bendahara" className="bg-slate-800">Bendahara</option>
                    <option value="sekretaris" className="bg-slate-800">Sekretaris</option>
                    <option value="admin" className="bg-slate-800">Admin</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-base font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="flex-1 py-4 rounded-2xl text-base font-bold text-white transition-all shadow-lg shadow-blue-500/30 disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
