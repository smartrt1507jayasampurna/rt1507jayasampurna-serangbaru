import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSessionActivity } from "@/lib/activity-log";

export async function PUT(req: NextRequest, { params }: { params: any }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat mengubah data warga" }, { status: 403 });
  }
  const { id } = await params;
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

    // 2. Update Warga
    const updated = await prisma.warga.update({
      where: { id },
      data: {
        nik: wargaData.nik,
        nama: wargaData.nama,
        tempatLahir: wargaData.tempatLahir,
        tanggalLahir: wargaData.tanggalLahir ? new Date(wargaData.tanggalLahir) : undefined,
        jenisKelamin: wargaData.jenisKelamin,
        alamat: wargaData.alamat,
        agama: wargaData.agama,
        statusPerkawinan: wargaData.statusPerkawinan,
        tanggalPerkawinan: wargaData.tanggalPerkawinan ? new Date(wargaData.tanggalPerkawinan) : null,
        pekerjaan: wargaData.pekerjaan,
        kewarganegaraan: wargaData.kewarganegaraan,
        noHp: wargaData.noHandphone || wargaData.noHp,
        statusHubungan: wargaData.statusHubungan,
        ayah: wargaData.ayah,
        ibu: wargaData.ibu,
        pendidikan: wargaData.pendidikan,
        golonganDarah: wargaData.golonganDarah,
        kartuKeluargaId: kk.id
      },
      include: {
        kartuKeluarga: true
      }
    });

    await logSessionActivity(session, {
      action: "UPDATE_WARGA",
      module: "Data Warga",
      description: `Memperbarui data warga: ${updated.nama}`,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("API Warga Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: any }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Hanya admin yang dapat menghapus data warga" }, { status: 403 });
  }
  const { id } = await params;
  
  try {
    const deleted = await prisma.warga.delete({
      where: { id }
    });
    await logSessionActivity(session, {
      action: "DELETE_WARGA",
      module: "Data Warga",
      description: `Menghapus data warga: ${deleted.nama}`,
    });
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
