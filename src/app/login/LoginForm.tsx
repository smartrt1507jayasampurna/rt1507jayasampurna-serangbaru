"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, User, Eye, EyeOff, ArrowRight, HelpCircle } from "lucide-react";
import InstallPwaButton from "@/components/ui/InstallPwaButton";

const emptySubscribe = () => () => { };

export default function LoginForm() {
  const router = useRouter();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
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
        if (data && typeof data === "object") {
          setIdentity((prev) => ({
            rt_name: data.rt_name || prev.rt_name,
            rw_name: data.rw_name || prev.rw_name,
            wilayah_name: data.wilayah_name !== undefined ? data.wilayah_name : prev.wilayah_name,
            app_title: data.app_title || prev.app_title,
            logo_url: data.logo_url || prev.logo_url,
          }));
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden bg-gradient-to-br from-[#DCE3FF] via-[#ECE7FF] to-[#FBF3EC]">
      {/* Soft Pastel 3D Ambient Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-gradient-to-br from-[#818CF8]/35 to-[#6366F1]/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-gradient-to-tr from-[#FBCFE8]/45 to-[#FDE68A]/30 blur-2xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-[420px] relative z-10"
      >
        {/* Top Floating 3D Clay Emblem */}
        <div className="flex flex-col items-center text-center -mb-10 relative z-20">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", delay: 0.1 }}
            className="w-24 h-24 rounded-full bg-white p-1.5 border-4 border-white shadow-[0_14px_30px_rgba(37,99,235,0.22),inset_0_2px_4px_rgba(255,255,255,1)] overflow-hidden"
          >
            <img
              src={identity.logo_url}
              alt="Logo RT"
              className="w-full h-full object-cover rounded-full"
            />
          </motion.div>
        </div>

        {/* Warm Cream 3D Clay Card (matching second reference image) */}
        <div className="clay-cream-card pt-14 pb-7 px-5 sm:px-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#1E1B4B]">
              {identity.app_title}
            </h1>
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#6366F1] mt-1">
              {identity.rt_name} • {identity.rw_name} • {identity.wilayah_name}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username Pill Input with 3D Cobalt Icon Badge */}
            <div className="clay-pill-input rounded-full h-14 sm:h-[60px] flex items-center pl-1.5 pr-5 gap-3.5 transition-all focus-within:ring-2 focus-within:ring-blue-500/30">
              <div className="clay-badge-blue w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white shrink-0">
                <User className="w-5 h-5 stroke-[2.4]" />
              </div>
              <input
                type="text"
                aria-label="Username"
                className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-700 placeholder:text-slate-400 placeholder:font-medium outline-none"
                placeholder="Username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>

            {/* Password Pill Input with 3D Cobalt Icon Badge + Eye Toggle */}
            <div className="clay-pill-input rounded-full h-14 sm:h-[60px] flex items-center pl-1.5 pr-4 gap-3.5 transition-all focus-within:ring-2 focus-within:ring-blue-500/30">
              <div className="clay-badge-blue w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white shrink-0">
                <Lock className="w-5 h-5 stroke-[2.4]" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                aria-label="Password"
                className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-700 placeholder:text-slate-400 placeholder:font-medium outline-none"
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan Password" : "Lihat Password"}
                className="p-1.5 rounded-full text-slate-700 hover:text-blue-600 hover:bg-slate-100 transition-colors shrink-0"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 stroke-[2.2]" />
                ) : (
                  <Eye className="w-5 h-5 stroke-[2.2]" />
                )}
              </button>
            </div>

            {/* Forgot Password Link (matching right-aligned blue link in image 2) */}
            <div className="flex justify-end px-1">
              <button
                type="button"
                onClick={() => setShowForgotHelp((prev) => !prev)}
                className="text-xs sm:text-sm font-bold text-[#1D4ED8] hover:text-blue-800 transition-colors"
              >
                Lupa Password?
              </button>
            </div>

            <AnimatePresence>
              {showForgotHelp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50 border border-blue-100 text-xs text-blue-800">
                    <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      Silakan hubungi <strong>Ketua RT / Admin</strong> untuk mengatur ulang username atau password akun warga Anda.
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-rose-600 text-xs font-bold text-center p-3 rounded-2xl bg-rose-50 border border-rose-200"
              >
                {error}
              </motion.div>
            )}

            {/* 3D Clay Pill Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="clay-btn-blue w-full h-14 sm:h-[58px] rounded-full font-extrabold text-base sm:text-lg text-white flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 mt-1"
            >
              <span>{loading ? "Memproses..." : "Login"}</span>
              {!loading && <ArrowRight className="w-5 h-5 stroke-[2.6]" />}
            </button>
          </form>

          <InstallPwaButton />
        </div>
      </motion.div>
    </div>
  );
}
