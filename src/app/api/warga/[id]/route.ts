import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createClient } from "@libsql/client";
import path from "path";
import crypto from "crypto";

const libsql = createClient({
  url: "file:" + path.resolve(process.cwd(), "prisma/dev.db"),
});

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();

  const { 
    noKK, namaKepalaKeluarga, alamatKK, rtRw, kodePos, desaKelurahan, kecamatan, kabupatenKota, provinsi,
    ...wargaData 
  } = body;

  try {
    // 1. Upsert Kartu Keluarga
    let kkRes = await libsql.execute({
      sql: "SELECT id FROM KartuKeluarga WHERE noKK = ?",
      args: [noKK]
    });

    let kkId;
    if (kkRes.rows.length > 0) {
      kkId = kkRes.rows[0].id;
      await libsql.execute({
        sql: `UPDATE KartuKeluarga SET 
          namaKepalaKeluarga = ?, alamat = ?, rtRw = ?, kodePos = ?, 
          desaKelurahan = ?, kecamatan = ?, kabupatenKota = ?, provinsi = ?, 
          updatedAt = CURRENT_TIMESTAMP 
          WHERE id = ?`,
        args: [namaKepalaKeluarga, alamatKK, rtRw, kodePos, desaKelurahan, kecamatan, kabupatenKota, provinsi, kkId]
      });
    } else {
      kkId = crypto.randomUUID();
      await libsql.execute({
        sql: `INSERT INTO KartuKeluarga (id, noKK, namaKepalaKeluarga, alamat, rtRw, kodePos, desaKelurahan, kecamatan, kabupatenKota, provinsi, createdAt, updatedAt) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        args: [kkId, noKK, namaKepalaKeluarga, alamatKK, rtRw, kodePos, desaKelurahan, kecamatan, kabupatenKota, provinsi]
      });
    }

    // 2. Update Warga
    await libsql.execute({
      sql: `UPDATE Warga SET 
        nik = ?, nama = ?, tempatLahir = ?, tanggalLahir = ?, jenisKelamin = ?, 
        alamat = ?, agama = ?, statusPerkawinan = ?, tanggalPerkawinan = ?, 
        pekerjaan = ?, kewarganegaraan = ?, noHandphone = ?, statusHubungan = ?, 
        statusWarga = ?, keterangan = ?, kartuKeluargaId = ?, updatedAt = CURRENT_TIMESTAMP
        WHERE id = ?`,
      args: [
        wargaData.nik, wargaData.nama, wargaData.tempatLahir, wargaData.tanggalLahir,
        wargaData.jenisKelamin, wargaData.alamat, wargaData.agama, wargaData.statusPerkawinan,
        wargaData.tanggalPerkawinan, wargaData.pekerjaan, wargaData.kewarganegaraan,
        wargaData.noHandphone, wargaData.statusHubungan, wargaData.statusWarga,
        wargaData.keterangan, kkId, id
      ]
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("API Warga Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  
  try {
    await libsql.execute({
      sql: "DELETE FROM Warga WHERE id = ?",
      args: [id]
    });
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
