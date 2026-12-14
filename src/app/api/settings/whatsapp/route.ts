import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getServerIdentity } from "@/lib/identity";
import { logSessionActivity } from "@/lib/activity-log";

export async function GET() {
  try {
    const [settings, identity] = await Promise.all([
      prisma.appSetting.findMany({
        where: {
          key: {
            in: ["whatsapp_rt", "whatsapp_satpam", "fonnte_token"],
          },
        },
      }),
      getServerIdentity(),
    ]);

    const config: Record<string, string> = {
      whatsapp_rt: "081234567890",
      whatsapp_satpam: "081298765432",
      fonnte_token: "",
      rt_name: `${identity.rt_name} ${identity.rw_name} ${identity.wilayah_name}`.trim(),
    };

    settings.forEach((s) => {
      config[s.key] = s.value;
    });

    return NextResponse.json(config);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Gagal mengambil pengaturan WhatsApp:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as { role?: string })?.role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await req.json();
    const { whatsapp_rt, whatsapp_satpam, fonnte_token } = body;

    const entries = [
      { key: "whatsapp_rt", value: whatsapp_rt || "" },
      { key: "whatsapp_satpam", value: whatsapp_satpam || "" },
      { key: "fonnte_token", value: fonnte_token || "" },
    ];

    for (const entry of entries) {
      await prisma.appSetting.upsert({
        where: { key: entry.key },
        update: { value: entry.value },
        create: { key: entry.key, value: entry.value },
      });
    }

    await logSessionActivity(session, {
      action: "UPDATE_WHATSAPP",
      module: "Pengaturan",
      description: `Memperbarui konfigurasi WhatsApp RT (${whatsapp_rt || "-"}) & Satpam (${whatsapp_satpam || "-"})`,
    });

    return NextResponse.json({ success: true, message: "Pengaturan WhatsApp berhasil disimpan" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Gagal menyimpan pengaturan WhatsApp:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
