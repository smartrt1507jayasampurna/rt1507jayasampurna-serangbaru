"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error caught by boundary:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="bg-slate-950 text-white min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900/90 border border-white/10 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <h2 className="text-lg font-bold text-white">Terjadi Gangguan Server Sementara</h2>
          <p className="text-sm text-white/60">
            Halaman tidak dapat dimuat saat ini. Silakan muat ulang atau kembali ke halaman utama.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => reset()}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all cursor-pointer"
            >
              Muat Ulang
            </button>
            <a
              href="/login"
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all"
            >
              Ke Halaman Login
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
