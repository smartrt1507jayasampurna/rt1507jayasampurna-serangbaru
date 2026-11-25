import { prisma } from "@/lib/prisma";

const ALL_SQL = `
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'warga',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "KartuKeluarga" (
    "id" TEXT NOT NULL,
    "noKK" TEXT NOT NULL,
    "namaKepalaKeluarga" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "rtRw" TEXT NOT NULL,
    "kodePos" TEXT NOT NULL,
    "desaKelurahan" TEXT NOT NULL,
    "kecamatan" TEXT NOT NULL,
    "kabupatenKota" TEXT NOT NULL,
    "provinsi" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KartuKeluarga_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Warga" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "jenisKelamin" TEXT NOT NULL,
    "tempatLahir" TEXT NOT NULL,
    "tanggalLahir" TIMESTAMP(3) NOT NULL,
    "agama" TEXT NOT NULL,
    "pendidikan" TEXT NOT NULL,
    "pekerjaan" TEXT NOT NULL,
    "golonganDarah" TEXT NOT NULL,
    "statusPerkawinan" TEXT NOT NULL,
    "tanggalPerkawinan" TIMESTAMP(3),
    "statusHubungan" TEXT NOT NULL,
    "kewarganegaraan" TEXT NOT NULL,
    "ayah" TEXT NOT NULL,
    "ibu" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "noHp" TEXT,
    "kartuKeluargaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Warga_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "KasRT" (
    "id" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "keterangan" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "buktiFoto" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KasRT_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Laporan" (
    "id" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pelapor" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "isiLaporan" TEXT NOT NULL DEFAULT '',
    "buktiUrl" TEXT NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'Baru',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Laporan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Inventaris" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "fotoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Inventaris_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SuratRequest" (
    "id" TEXT NOT NULL,
    "noSurat" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Sedang di Proses',
    "pemohon" TEXT NOT NULL,
    "userId" TEXT NOT NULL DEFAULT 'unknown',
    "tanggal" TEXT NOT NULL,
    "waktu" TEXT NOT NULL,
    "formData" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SuratRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "VotingCandidate" (
    "id" TEXT NOT NULL,
    "noUrut" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "visi" TEXT NOT NULL,
    "misi" TEXT NOT NULL,
    "fotoUrl" TEXT,
    "votes" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "VotingCandidate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "VotingVoter" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "hasVoted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "VotingVoter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "VotingLog" (
    "id" TEXT NOT NULL,
    "timestamp" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VotingLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "GaleriFolder" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GaleriFolder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Galeri" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT NOT NULL,
    "folderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Galeri_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PanicAlert" (
    "id" TEXT NOT NULL,
    "namaPelapor" TEXT NOT NULL,
    "noHp" TEXT,
    "lokasi" TEXT NOT NULL,
    "kategori" TEXT NOT NULL DEFAULT 'Keamanan',
    "keterangan" TEXT,
    "gpsCoords" TEXT,
    "status" TEXT NOT NULL DEFAULT 'AKTIF',
    "ditanganiOleh" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PanicAlert_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AppSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CCTVCamera" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "streamUrl" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'hls',
    "status" TEXT NOT NULL DEFAULT 'ONLINE',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CCTVCamera_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX IF NOT EXISTS "KartuKeluarga_noKK_key" ON "KartuKeluarga"("noKK");
CREATE UNIQUE INDEX IF NOT EXISTS "Warga_nik_key" ON "Warga"("nik");
CREATE UNIQUE INDEX IF NOT EXISTS "VotingVoter_nik_key" ON "VotingVoter"("nik");
CREATE UNIQUE INDEX IF NOT EXISTS "AppSetting_key_key" ON "AppSetting"("key");

INSERT INTO "User" ("id", "username", "password", "name", "role", "createdAt")
VALUES 
  ('usr_admin_01', 'admin', '$2b$10$d.ZjC3f9NjNV8jqhqLdsSODHpEXIunYMpJ995kq4eysRYsyoskViC', 'Administrator RT', 'admin', NOW()),
  ('usr_warga_01', 'warga', '$2b$10$nc.Z95pDZuHqYFweNQ8rvuS4C1z1UrMB.5zBuKywneqWVbgnMnn26', 'Warga RT', 'warga', NOW())
ON CONFLICT ("username") DO NOTHING;
`;

let tablesInitialized = false;

export async function ensureTablesExist() {
  if (tablesInitialized) return true;
  try {
    // Quick check if User table already exists and has records
    await prisma.$queryRawUnsafe('SELECT 1 FROM "User" LIMIT 1;');
    tablesInitialized = true;
    return true;
  } catch (checkError: any) {
    // If table doesn't exist, execute all DDL at once in a single statement
    console.log("Initializing database tables on Supabase...");
    try {
      await prisma.$executeRawUnsafe(ALL_SQL);
      tablesInitialized = true;
      return true;
    } catch (createError) {
      console.error("Schema creation error:", createError);
      throw createError;
    }
  }
}
