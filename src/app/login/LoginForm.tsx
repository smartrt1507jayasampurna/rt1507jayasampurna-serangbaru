"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, User, LogIn, Shield } from "lucide-react";
import InstallPwaButton from "@/components/ui/InstallPwaButton";

export default function LoginForm() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isClientRt11 = typeof window !== "undefined" && (
    window.location.href.includes("11") ||
    window.location.hostname.includes("11") ||
    window.location.href.toLowerCase().includes("rt11")
  );

  const [identity, setIdentity] = useState({
    rt_name: isClientRt11 ? "RT 11" : "RT 04",
    rw_name: isClientRt11 ? "RW 16" : "RW 016",
    wilayah_name: isClientRt11 ? "Margahayu Bekasi" : "MARGAHAYU",
    app_title: "SMART RT",
    logo_url: isClientRt11 ? "/images/logo-rt11.jpg" : "/images/logo-rt.png",
  });

  useEffect(() => {
    setMounted(true);
    try {
      const cachedIdentity = localStorage.getItem("app_identity");
      const cachedLogo = localStorage.getItem("app_logo_url");
      if (cachedIdentity) {
        const parsed = JSON.parse(cachedIdentity);
        if (isClientRt11 && (parsed.logo_url?.includes("logo-rt.png") || parsed.logo_url?.includes("logo.png"))) {
          parsed.logo_url = "/images/logo-rt11.jpg";
          parsed.rt_name = "RT 11";
          parsed.rw_name = "RW 16";
          parsed.wilayah_name = "Margahayu Bekasi";
        }
        setIdentity(parsed);
      } else if (cachedLogo) {
        const logo = isClientRt11 && (cachedLogo.includes("logo-rt.png") || cachedLogo.includes("logo.png"))
          ? "/images/logo-rt11.jpg"
          : cachedLogo;
        setIdentity((prev) => ({ ...prev, logo_url: logo }));
      }
    } catch { }

    const fetchIdentity = async () => {
      try {
        const res = await fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data && data.logo_url) {
            let finalLogo = data.logo_url;
            if (isClientRt11 && (finalLogo.includes("logo-rt.png") || finalLogo.includes("logo.png"))) {
              finalLogo = "/images/logo-rt11.jpg";
            }
            const resolved = {
              rt_name: data.rt_name || (isClientRt11 ? "RT 11" : "RT 04"),
              rw_name: data.rw_name || (isClientRt11 ? "RW 16" : "RW 016"),
              wilayah_name: data.wilayah_name || (isClientRt11 ? "Margahayu Bekasi" : "MARGAHAYU"),
              app_title: data.app_title || "SMART RT",
              logo_url: finalLogo,
            };
            setIdentity(resolved);
            try {
              localStorage.setItem("app_logo_url", resolved.logo_url);
              localStorage.setItem("app_identity", JSON.stringify(resolved));
            } catch { }
          }
        }
      } catch { }
    };

    fetchIdentity();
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
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-slate-950">
      {/* Aesthetic Background Logo (Dynamic) */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.07] overflow-hidden">
        <motion.img
          src={identity.logo_url}
          alt=""
          initial={{ scale: 0.8, opacity: 0, rotate: -5 }}
          animate={{ scale: 1.5, opacity: 1, rotate: 5 }}
          transition={{ duration: 30, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          className="w-[110%] h-[110%] max-w-none object-contain grayscale brightness-200 blur-[1px]"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo/Header with Dynamic Logo & RT/RW Name */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className="inline-flex items-center justify-center w-32 h-32 mb-4 rounded-full bg-slate-900/60 border-2 border-white/10 shadow-[0_0_60px_rgba(255,255,255,0.15)] overflow-hidden"
          >
            <img
              src={identity.logo_url}
              alt="Logo RT"
              className="w-full h-full object-cover rounded-full"
            />
          </motion.div>
          <h1 className="text-4xl font-black tracking-[0.2em] uppercase">
            {identity.app_title.slice(0, 5)}
            <span className="text-blue-400">{identity.app_title.slice(5) || "RT"}</span>
          </h1>
          <p className="text-white/50 text-xs font-bold tracking-widest mt-2 uppercase">
            {identity.rt_name} {identity.rw_name} {identity.wilayah_name}
          </p>
        </div>

        {/* Login Card */}
        <div className="glass-card">
          <h2 className="text-xl font-semibold mb-6 text-center">Masuk ke Sistem</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-white/80">Username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  className="glass-input w-full pl-14 pr-5 py-4 rounded-xl text-base"
                  placeholder="Masukkan username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-white/80">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="password"
                  className="glass-input w-full pl-14 pr-5 py-4 rounded-xl text-base"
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
                className="text-red-400 text-sm text-center p-3 rounded-xl bg-red-500/10 border border-red-500/20"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 py-4 px-8 rounded-xl font-bold text-lg transition-all duration-300 disabled:opacity-60"
              style={{ background: "-gradient(135deg, #6366f1, #8b5cf6)" }}
            >
              <LogIn className="w-4 h-4" />
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <InstallPwaButton />
        </div>linear
      </motion.div>
    </div>
  );
}
