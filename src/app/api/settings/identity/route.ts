import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: ["rt_name", "rw_name", "wilayah_name", "app_title", "logo_url"],
        },
      },
    });

    const config: Record<string, string> = {
      rt_name: "RT 04",
      rw_name: "RW 016",
      wilayah_name: "MARGAHAYU",
      app_title: "SMART RT",
      logo_url: "/images/logo-rt.png",
    };

    settings.forEach((s) => {
      if (s.value) config[s.key] = s.value;
    });

    return NextResponse.json(config);
  } catch (error: any) {
    console.error("Gagal mengambil identitas RT/RW:", error);
    return NextResponse.json(
      {
        rt_name: "RT 04",
        rw_name: "RW 016",
        wilayah_name: "MARGAHAYU",
        app_title: "SMART RT",
        logo_url: "/images/logo-rt.png",
      },
      { status: 200 }
    );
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

    const entries = [
      { key: "rt_name", value: rt_name || "RT 04" },
      { key: "rw_name", value: rw_name || "RW 016" },
      { key: "wilayah_name", value: wilayah_name || "MARGAHAYU" },
      { key: "app_title", value: app_title || "SMART RT" },
      { key: "logo_url", value: logo_url || "/images/logo-rt.png" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Identitas RT, RW, dan Logo berhasil diperbarui!",
    });
  } catch (error: any) {
    console.error("Gagal menyimpan identitas RT/RW:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

