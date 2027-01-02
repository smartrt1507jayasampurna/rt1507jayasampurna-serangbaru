import { prisma } from "./prisma";
import { AppIdentity, DEFAULT_IDENTITY, IDENTITY_KEYS } from "./identity-types";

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
    kecamatan: process.env.NEXT_PUBLIC_KECAMATAN || DEFAULT_IDENTITY.kecamatan,
    kota_kabupaten: process.env.NEXT_PUBLIC_KOTA_KABUPATEN || DEFAULT_IDENTITY.kota_kabupaten,
    kodepos: process.env.NEXT_PUBLIC_KODEPOS || DEFAULT_IDENTITY.kodepos,
    app_title: process.env.NEXT_PUBLIC_APP_TITLE || DEFAULT_IDENTITY.app_title,
    logo_url: process.env.NEXT_PUBLIC_LOGO_URL || (isRt11 ? "/images/logo-rt11.jpg" : DEFAULT_IDENTITY.logo_url),
    kop_logo_url: process.env.NEXT_PUBLIC_KOP_LOGO_URL || DEFAULT_IDENTITY.kop_logo_url,
  };

  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: { in: [...IDENTITY_KEYS] },
      },
    });
    const requiredKeys = new Set<string>(["rt_name", "rw_name", "app_title", "logo_url"]);
    settings.forEach((s) => {
      if (s.value !== null && s.value !== undefined) {
        if (requiredKeys.has(s.key) && !s.value.trim()) return;
        (base as unknown as Record<string, string>)[s.key] = s.value;
      }
    });
  } catch {
    // Fallback to base defaults
  }

  return base;
}
