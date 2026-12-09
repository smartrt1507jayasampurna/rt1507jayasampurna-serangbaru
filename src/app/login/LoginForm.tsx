"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, User, LogIn } from "lucide-react";
import InstallPwaButton from "@/components/ui/InstallPwaButton";

const emptySubscribe = () => () => {};

export default function LoginForm() {
  const router = useRouter();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [identity, setIdentity] = useState({
    rt_name: "RT 04",
    rw_name: "RW 016",
    wilayah_name: "MARGAHAYU",
    app_title: "SMART RT",
    logo_url: "/images/logo-rt.png",
  });

  useEffect(() => {
    fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.logo_url) {
          setIdentity({
            rt_name: data.rt_name || "RT 04",
            rw_name: data.rw_name || "RW 016",
            wilayah_name: data.wilayah_name || "MARGAHAYU",
            app_title: data.app_title || "SMART RT",
            logo_url: data.logo_url || "/images/logo-rt.png",
          });
        }
      })
      .catch(() => { });
  }, []);

  if (!mounted) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      username: form.username.trim(),
      password: form.password,
      redirect: false,
    });

    if (result?.error) {
      if (result.error !== "CredentialsSignin") {
        setError(result.error);
      } else {
        setError("Username atau password salah!");
      }
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden bg-[#f4f6fc]">
      {/* Subtle Top Gradient Accent */}
      <div className="portal-hero-gradient absolute top-0 inset-x-0 h-72 rounded-b-[40px] shadow-md" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo/Header */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", delay: 0.1 }}
            className="inline-flex items-center justify-center w-24 h-24 mb-3 rounded-full bg-white/20 border-4 border-white/80 shadow-xl overflow-hidden"
          >
            <img
              src={identity.logo_url}
              alt="Logo RT"
              className="w-full h-full object-cover rounded-full"
            />
          </motion.div>
          <h1 className="text-3xl font-extrabold tracking-wide uppercase text-white drop-shadow-xs">
            {identity.app_title}
          </h1>
          <p className="text-white/85 text-xs font-semibold tracking-widest mt-1 uppercase">
            {identity.rt_name} • {identity.rw_name} • {identity.wilayah_name}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-indigo-950/10 border border-slate-100 p-6 sm:p-8">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-slate-900">Masuk ke Portal Warga</h2>
            <p className="text-xs text-slate-500 mt-1">
              Gunakan akun warga atau pengurus RT Anda
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-slate-600">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  className="glass-input w-full pl-11 pr-4 py-3.5 rounded-2xl text-sm"
                  placeholder="Masukkan username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-slate-600">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  className="glass-input w-full pl-11 pr-4 py-3.5 rounded-2xl text-sm"
                  placeholder="Masukkan password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-rose-600 text-xs font-semibold text-center p-3 rounded-xl bg-rose-50 border border-rose-200"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl font-bold text-sm sm:text-base text-white shadow-lg shadow-indigo-500/25 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
              style={{ background: "linear-gradient(135deg, #2B59FF 0%, #4F46E5 52%, #6D28D9 100%)" }}
            >
              <LogIn className="w-4 h-4" />
              {loading ? "Memproses..." : "Masuk Portal"}
            </button>
          </form>

          <InstallPwaButton />
        </div>
      </motion.div>
    </div>
  );
}
