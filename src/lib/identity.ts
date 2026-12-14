import { prisma } from "./prisma";
import { AppIdentity, DEFAULT_IDENTITY } from "./identity-types";

export async function getServerIdentity(): Promise<AppIdentity> {
  const isRt11 =
    (process.env.NEXT_PUBLIC_RT_NAME && process.env.NEXT_PUBLIC_RT_NAME.includes("11")) ||
    (process.env.NEXT_PUBLIC_LOGO_URL && process.env.NEXT_PUBLIC_LOGO_URL.includes("11")) ||
    (process.env.VERCEL_PROJECT_NAME && process.env.VERCEL_PROJECT_NAME.includes("11")) ||
    (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("11")) ||
    (process.env.VERCEL_URL && process.env.VERCEL_URL.includes("11")) ||
    (process.env.DATABASE_URL &&
      (process.env.DATABASE_URL.includes("supabase") || process.env.DATABASE_URL.includes("postgres"))) ||
    (process.env.DIRECT_URL && process.env.DIRECT_URL.includes("supabase"));

  const base: AppIdentity = {
    rt_name: process.env.NEXT_PUBLIC_RT_NAME || (isRt11 ? "RT 11" : DEFAULT_IDENTITY.rt_name),
    rw_name: process.env.NEXT_PUBLIC_RW_NAME || (isRt11 ? "RW 16" : DEFAULT_IDENTITY.rw_name),
    wilayah_name:
      process.env.NEXT_PUBLIC_WILAYAH_NAME || (isRt11 ? "Margahayu Bekasi" : DEFAULT_IDENTITY.wilayah_name),
    app_title: process.env.NEXT_PUBLIC_APP_TITLE || DEFAULT_IDENTITY.app_title,
    logo_url: process.env.NEXT_PUBLIC_LOGO_URL || (isRt11 ? "/images/logo-rt11.jpg" : DEFAULT_IDENTITY.logo_url),
  };

  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: { in: ["rt_name", "rw_name", "wilayah_name", "app_title", "logo_url"] },
      },
    });
    settings.forEach((s) => {
      if (s.value) {
        (base as unknown as Record<string, string>)[s.key] = s.value;
      }
    });
  } catch {
    // Fallback to base defaults
  }

  return base;
}
