import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
});

const nextConfig: NextConfig = {
  turbopack: {},
  experimental: {},
  allowedDevOrigins: ["192.168.18.7", "localhost"],
  env: {
    MY_DB_URL: "file:D:\\projek\\smart-rt-nextjs\\prisma\\dev.db",
  },
};

export default withPWA(nextConfig);
