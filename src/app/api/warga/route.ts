import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSessionActivity } from "@/lib/activity-log";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  
  const warga = await prisma.warga.findMany({
    include: {
      kartuKeluarga: true
    },
    orderBy: {
      nama: "asc"
    }
  });
  
  return NextResponse.json(warga);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!session || (role !== "admin" && role !== "sekretaris")) {
    return NextResponse.json({ error: "Forbidden: Hanya admin atau sekretaris yang dapat menambah data warga" }, { status: 403 });
  }
  const body = await req.json();
  
  const { 
    noKK, namaKepalaKeluarga, alamatKK, rtRw, kodePos, desaKelurahan, kecamatan, kabupatenKota, provinsi,
    ...wargaData 
  } = body;

  try {
    // 1. Find or create Kartu Keluarga
    let kk = await prisma.kartuKeluarga.findUnique({
      where: { noKK }
    });

    if (kk) {
      kk = await prisma.kartuKeluarga.update({
        where: { id: kk.id },
        data: {
          namaKepalaKeluarga,
          alamat: alamatKK,
          rtRw,
          kodePos,
          desaKelurahan,
          kecamatan,
          kabupatenKota,
          provinsi,
        }
      });
    } else {
      kk = await prisma.kartuKeluarga.create({
        data: {
          noKK,
          namaKepalaKeluarga,
          alamat: alamatKK,
          rtRw,
          kodePos,
          desaKelurahan,
          kecamatan,
          kabupatenKota,
          provinsi,
        }
      });
    }

    // 2. Create Warga
    const warga = await prisma.warga.create({
      data: {
        nik: wargaData.nik,
        nama: wargaData.nama,
        tempatLahir: wargaData.tempatLahir,
        tanggalLahir: new Date(wargaData.tanggalLahir),
        jenisKelamin: wargaData.jenisKelamin,
        alamat: wargaData.alamat,
        agama: wargaData.agama,
        statusPerkawinan: wargaData.statusPerkawinan,
        tanggalPerkawinan: wargaData.tanggalPerkawinan ? new Date(wargaData.tanggalPerkawinan) : null,
        pekerjaan: wargaData.pekerjaan,
        kewarganegaraan: wargaData.kewarganegaraan,
        noHp: wargaData.noHandphone || wargaData.noHp,
        statusHubungan: wargaData.statusHubungan,
        ayah: wargaData.ayah || "",
        ibu: wargaData.ibu || "",
        pendidikan: wargaData.pendidikan || "",
        golonganDarah: wargaData.golonganDarah || "-",
        kartuKeluargaId: kk.id
      }
    });

    await logSessionActivity(session, {
      action: "CREATE_WARGA",
      module: "Data Warga",
      description: `Menambahkan warga baru: ${warga.nama} (KK: ${kk.noKK})`,
    });

    return NextResponse.json({ success: true, id: warga.id });
  } catch (error: any) {
    console.error("API Warga Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
