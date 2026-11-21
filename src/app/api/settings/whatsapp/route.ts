import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const settings = await prisma.appSetting.findMany({
      where: {
        key: {
          in: ["whatsapp_rt", "whatsapp_satpam", "fonnte_token", "rt_name"],
        },
      },
    });

    const config: Record<string, string> = {
      whatsapp_rt: "081234567890",
      whatsapp_satpam: "081298765432",
      fonnte_token: "",
      rt_name: "RT 04 Margahayu",
    };

    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    return NextResponse.json(config);
  } catch (error: any) {
    console.error("Gagal mengambil pengaturan WhatsApp:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await req.json();
    const { whatsapp_rt, whatsapp_satpam, fonnte_token, rt_name } = body;

    const entries = [
      { key: "whatsapp_rt", value: whatsapp_rt || "" },
      { key: "whatsapp_satpam", value: whatsapp_satpam || "" },
      { key: "fonnte_token", value: fonnte_token || "" },
      { key: "rt_name", value: rt_name || "RT 04 Margahayu" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    return NextResponse.json({ success: true, message: "Pengaturan WhatsApp berhasil disimpan" });
  } catch (error: any) {
    console.error("Gagal menyimpan pengaturan WhatsApp:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

