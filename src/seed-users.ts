import { prisma } from "./lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 10);
  const wargaPassword = await bcrypt.hash("warga123", 10);

  console.log("Seeding admin...");
  await prisma.user.upsert({
    where: { username: "admin" },
    update: { password: adminPassword },
    create: {
      username: "admin",
      password: adminPassword,
      name: "Administrator",
      role: "admin",
    },
  });

  console.log("Seeding warga...");
  await prisma.user.upsert({
    where: { username: "warga" },
    update: { 
      password: wargaPassword,
      name: "Warga RT 04"
    },
    create: {
      username: "warga",
      password: wargaPassword,
      name: "Warga RT 04",
      role: "warga",
    },
  });

  console.log("Database seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
