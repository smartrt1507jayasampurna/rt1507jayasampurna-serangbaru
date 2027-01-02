import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { logSessionActivity } from "@/lib/activity-log";
import { DEFAULT_IDENTITY, IDENTITY_KEYS } from "@/lib/identity-types";

export const dynamic = "force-dynamic";

function getDefaultConfig(req?: Request) {
  const host = req?.headers.get("host") || "";
  const referer = req?.headers.get("referer") || "";

  const isRt11 =
    (process.env.NEXT_PUBLIC_RT_NAME && process.env.NEXT_PUBLIC_RT_NAME.includes("11")) ||
    (process.env.NEXT_PUBLIC_LOGO_URL && process.env.NEXT_PUBLIC_LOGO_URL.includes("11")) ||
    (process.env.VERCEL_PROJECT_NAME && process.env.VERCEL_PROJECT_NAME.includes("11")) ||
    (process.env.NEXTAUTH_URL && process.env.NEXTAUTH_URL.includes("11")) ||
    (process.env.VERCEL_URL && process.env.VERCEL_URL.includes("11")) ||
    (process.env.DATABASE_URL && (process.env.DATABASE_URL.includes("supabase") || process.env.DATABASE_URL.includes("postgres"))) ||
    (process.env.DIRECT_URL && process.env.DIRECT_URL.includes("supabase")) ||
    host.includes("11") ||
    referer.includes("11");

  return {
    rt_name: process.env.NEXT_PUBLIC_RT_NAME || (isRt11 ? "RT 11" : DEFAULT_IDENTITY.rt_name),
    rw_name: process.env.NEXT_PUBLIC_RW_NAME || (isRt11 ? "RW 16" : DEFAULT_IDENTITY.rw_name),
    wilayah_name: process.env.NEXT_PUBLIC_WILAYAH_NAME || (isRt11 ? "Margahayu Bekasi" : DEFAULT_IDENTITY.wilayah_name),
    kecamatan: process.env.NEXT_PUBLIC_KECAMATAN || DEFAULT_IDENTITY.kecamatan,
    kota_kabupaten: process.env.NEXT_PUBLIC_KOTA_KABUPATEN || DEFAULT_IDENTITY.kota_kabupaten,
    kodepos: process.env.NEXT_PUBLIC_KODEPOS || DEFAULT_IDENTITY.kodepos,
    app_title: process.env.NEXT_PUBLIC_APP_TITLE || DEFAULT_IDENTITY.app_title,
    logo_url: process.env.NEXT_PUBLIC_LOGO_URL || (isRt11 ? "/images/logo-rt11.jpg" : DEFAULT_IDENTITY.logo_url),
    kop_logo_url: process.env.NEXT_PUBLIC_KOP_LOGO_URL || DEFAULT_IDENTITY.kop_logo_url,
  };
}

export async function GET(req: Request) {
  const defaultConfig = getDefaultConfig(req);
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: [...IDENTITY_KEYS],
        },
      },
    });

    const config: Record<string, string> = { ...defaultConfig };
    const requiredKeys = new Set<string>(["rt_name", "rw_name", "app_title", "logo_url"]);

    settings.forEach((s) => {
      if (s.value !== null && s.value !== undefined) {
        if (requiredKeys.has(s.key) && !s.value.trim()) return;
        config[s.key] = s.value;
      }
    });

    return NextResponse.json(config, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error: any) {
    console.error("Gagal mengambil identitas RT/RW:", error);
    return NextResponse.json(defaultConfig, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak: Hanya admin yang dapat mengubah identitas RT/RW" }, { status: 403 });
    }

    const body = await req.json();
    const {
      rt_name,
      rw_name,
      wilayah_name,
      kecamatan,
      kota_kabupaten,
      kodepos,
      app_title,
      logo_url,
      kop_logo_url,
    } = body;
    const defaultConfig = getDefaultConfig(req);

    const normalizeOptional = (val: unknown, fallback: string) =>
      typeof val === "string" ? val.trim() : fallback;

    const entries = [
      { key: "rt_name", value: (typeof rt_name === "string" && rt_name.trim()) ? rt_name.trim() : defaultConfig.rt_name },
      { key: "rw_name", value: (typeof rw_name === "string" && rw_name.trim()) ? rw_name.trim() : defaultConfig.rw_name },
      { key: "wilayah_name", value: normalizeOptional(wilayah_name, defaultConfig.wilayah_name) },
      { key: "kecamatan", value: normalizeOptional(kecamatan, "") },
      { key: "kota_kabupaten", value: normalizeOptional(kota_kabupaten, defaultConfig.kota_kabupaten) },
      { key: "kodepos", value: normalizeOptional(kodepos, "") },
      { key: "app_title", value: (typeof app_title === "string" && app_title.trim()) ? app_title.trim() : defaultConfig.app_title },
      { key: "logo_url", value: (typeof logo_url === "string" && logo_url.trim()) ? logo_url : defaultConfig.logo_url },
      { key: "kop_logo_url", value: typeof kop_logo_url === "string" ? kop_logo_url : "" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    const savedConfig: Record<string, string> = {};
    entries.forEach((e) => { savedConfig[e.key] = e.value; });

    await logSessionActivity(session, {
      action: "UPDATE_IDENTITY",
      module: "Pengaturan",
      description: `Mengubah identitas aplikasi: ${savedConfig.app_title} (${savedConfig.rt_name} ${savedConfig.rw_name} ${savedConfig.wilayah_name})`,
    });

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/surat", "layout");
    revalidatePath("/dashboard/pengaturan");
    revalidatePath("/login");
    revalidatePath("/", "layout");

    return NextResponse.json({
      success: true,
      message: "Identitas RT, RW, dan Logo berhasil diperbarui!",
      data: savedConfig,
    }, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error: any) {
    console.error("Gagal menyimpan identitas RT/RW:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
