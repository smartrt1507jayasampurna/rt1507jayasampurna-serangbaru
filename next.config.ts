import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: false, // Enable in dev mode so we can test PWA
  register: true,
  skipWaiting: true,
});

const nextConfig: NextConfig = {
  turbopack: {},
  experimental: {
    turbopack: {}
  },
  allowedDevOrigins: ["192.168.18.7", "localhost"],
  env: {
    MY_DB_URL: "file:D:\\projek\\smart-rt-nextjs\\prisma\\dev.db",
  },
};

export default withPWA(nextConfig);
