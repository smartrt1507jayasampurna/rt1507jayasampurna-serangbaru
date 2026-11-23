import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  formatPanicAlertMessage,
  generateWhatsAppLink,
  sendFonnteMessage,
} from "@/lib/whatsapp";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";

    const whereClause = activeOnly
      ? { status: { in: ["AKTIF", "DITANGANI"] } }
      : {};

    const alerts = await prisma.panicAlert.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(alerts);
  } catch (error: any) {
    console.error("Gagal mengambil data Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const { namaPelapor, lokasi, kategori, keterangan, gpsCoords, noHp } = body;

    const alert = await prisma.panicAlert.create({
      data: {
        namaPelapor: namaPelapor || session?.user?.name || "Warga Anonim",
        lokasi: lokasi || "Wilayah RT 04",
        kategori: kategori || "Keamanan",
        keterangan: keterangan || "",
        gpsCoords: gpsCoords || "",
        noHp: noHp || "",
        status: "AKTIF",
      },
    });

    // Ambil nomor tujuan WhatsApp RT & Satpam dari Pengaturan
    const settings = await prisma.appSetting.findMany({
      where: {
        key: { in: ["whatsapp_rt", "whatsapp_satpam", "fonnte_token"] },
      },
    });

    let waRt = "";
    let waSatpam = "";
    let fonnteToken = "";

    settings.forEach((s) => {
      if (s.key === "whatsapp_rt") waRt = s.value;
      if (s.key === "whatsapp_satpam") waSatpam = s.value;
      if (s.key === "fonnte_token") fonnteToken = s.value;
    });

    const formattedMessage = formatPanicAlertMessage({
      namaPelapor: alert.namaPelapor,
      lokasi: alert.lokasi,
      kategori: alert.kategori,
      keterangan: alert.keterangan,
      gpsCoords: alert.gpsCoords,
      noHp: alert.noHp,
      waktu: new Date(alert.createdAt).toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      }),
    });

    // Direct WhatsApp Link untuk RT dan Satpam
    const waLinkRt = generateWhatsAppLink(waRt, formattedMessage);
    const waLinkSatpam = generateWhatsAppLink(waSatpam, formattedMessage);

    // Jika Fonnte Token ada, coba broadcast otomatis di latar belakang
    if (fonnteToken) {
      if (waRt) sendFonnteMessage(waRt, formattedMessage, fonnteToken).catch(console.error);
      if (waSatpam) sendFonnteMessage(waSatpam, formattedMessage, fonnteToken).catch(console.error);
    }

    return NextResponse.json({
      success: true,
      alert,
      formattedMessage,
      waLinkRt,
      waLinkSatpam,
    });
  } catch (error: any) {
    console.error("Gagal membuat Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin/pengurus yang dapat memperbarui status darurat" }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, ditanganiOleh } = body;

    const updated = await prisma.panicAlert.update({
      where: { id },
      data: {
        status,
        ditanganiOleh: ditanganiOleh || session.user?.name || "Pengurus RT",
      },
    });

    return NextResponse.json({ success: true, alert: updated });
  } catch (error: any) {
    console.error("Gagal mengupdate status Panic Alert:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

