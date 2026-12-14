import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { logSessionActivity } from "@/lib/activity-log";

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
    rt_name: process.env.NEXT_PUBLIC_RT_NAME || (isRt11 ? "RT 11" : "RT 04"),
    rw_name: process.env.NEXT_PUBLIC_RW_NAME || (isRt11 ? "RW 16" : "RW 016"),
    wilayah_name: process.env.NEXT_PUBLIC_WILAYAH_NAME || (isRt11 ? "Margahayu Bekasi" : "MARGAHAYU"),
    app_title: process.env.NEXT_PUBLIC_APP_TITLE || "SMART RT",
    logo_url: process.env.NEXT_PUBLIC_LOGO_URL || (isRt11 ? "/images/logo-rt11.jpg" : "/images/logo-rt.png"),
  };
}

export async function GET(req: Request) {
  const defaultConfig = getDefaultConfig(req);
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: ["rt_name", "rw_name", "wilayah_name", "app_title", "logo_url"],
        },
      },
    });

    const config: Record<string, string> = { ...defaultConfig };

    settings.forEach((s) => {
      if (s.value) config[s.key] = s.value;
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
    const { rt_name, rw_name, wilayah_name, app_title, logo_url } = body;
    const defaultConfig = getDefaultConfig();

    const entries = [
      { key: "rt_name", value: rt_name || defaultConfig.rt_name },
      { key: "rw_name", value: rw_name || defaultConfig.rw_name },
      { key: "wilayah_name", value: wilayah_name || defaultConfig.wilayah_name },
      { key: "app_title", value: app_title || defaultConfig.app_title },
      { key: "logo_url", value: logo_url || defaultConfig.logo_url },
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

    revalidatePath("/dashboard");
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
