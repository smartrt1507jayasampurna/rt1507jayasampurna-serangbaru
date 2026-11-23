import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// 4 Channel CCTV Bawaan Lingkungan RT 04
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

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let cameras = await prisma.cCTVCamera.findMany({
      orderBy: { orderIndex: "asc" },
    });

    // Otomatis seed 4 kamera jika database masih kosong
    if (cameras.length === 0) {
      for (const cam of DEFAULT_CAMERAS) {
        await prisma.cCTVCamera.create({ data: cam });
      }
      cameras = await prisma.cCTVCamera.findMany({
        orderBy: { orderIndex: "asc" },
      });
    }

    return NextResponse.json(cameras);
  } catch (error) {
    console.error("GET CCTV Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menambah kamera CCTV" }, { status: 403 });
    }

    const body = await req.json();
    const { name, location, streamUrl, type, status } = body;

    if (!name || !streamUrl) {
      return NextResponse.json({ error: "Nama dan URL Streaming wajib diisi" }, { status: 400 });
    }

    const count = await prisma.cCTVCamera.count();

    const created = await prisma.cCTVCamera.create({
      data: {
        name,
        location: location || "Lingkungan RT 04",
        streamUrl,
        type: type || "hls",
        status: status || "ONLINE",
        isDemo: false,
        orderIndex: count + 1,
      },
    });

    return NextResponse.json(created);
  } catch (error) {
    console.error("POST CCTV Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

