import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import CCTVView from "@/components/views/CCTVView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

const DEFAULT_CAMERAS = [
  {
    name: "Kamera 01 - Gerbang Utama RT 04",
    location: "Pintu Masuk Utama / Portal Depan",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    type: "hls",
    status: "ONLINE",
    isDemo: true,
    orderIndex: 1,
  },
  {
    name: "Kamera 02 - Pos Keamanan Terpadu",
    location: "Pos Jaga Satpam 24 Jam",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    type: "hls",
    status: "ONLINE",
    isDemo: true,
    orderIndex: 2,
  },
  {
    name: "Kamera 03 - Balai Warga & Taman",
    location: "Gedung Serbaguna & Lapangan",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    type: "hls",
    status: "ONLINE",
    isDemo: true,
    orderIndex: 3,
  },
  {
    name: "Kamera 04 - Pertigaan Blok A & B",
    location: "Perlintasan Utama Jalan Lingkungan",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    type: "hls",
    status: "ONLINE",
    isDemo: true,
    orderIndex: 4,
  },
];

export default async function CCTVPage() {
  let session: any = null;
  let serializedCameras: any[] = [];
  let satpamPhone = "081298765432";

  try {
    session = await getServerSession(authOptions);
    let cameras = await prisma.cCTVCamera.findMany({
      orderBy: { orderIndex: "asc" },
    });

    if (cameras.length === 0) {
      for (const cam of DEFAULT_CAMERAS) {
        await prisma.cCTVCamera.create({ data: cam });
      }
      cameras = await prisma.cCTVCamera.findMany({
        orderBy: { orderIndex: "asc" },
      });
    }

    serializedCameras = cameras.map((c: any) => ({
      ...c,
      createdAt: safeIsoDate(c.createdAt),
      updatedAt: safeIsoDate(c.updatedAt),
    }));

    const satpamSetting = await prisma.appSetting.findUnique({
      where: { key: "whatsapp_satpam" },
    });
    if (satpamSetting?.value) {
      satpamPhone = satpamSetting.value;
    }
  } catch (err: any) {
    if (err?.digest?.startsWith?.("DYNAMIC_SERVER_USAGE") || err?.message === "NEXT_REDIRECT") {
      throw err;
    }
    console.error("Error fetching CCTVPage data:", err);
  }

  const role = (session?.user as { role?: string })?.role || "warga";

  return (
    <CCTVView
      initialCameras={serializedCameras}
      userRole={role}
      satpamPhone={satpamPhone}
    />
  );
}

