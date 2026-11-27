import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import GaleriView from "@/components/views/GaleriView";
import { safeIsoDate } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function GaleriPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string })?.role || "warga";

  let serializedFolders: any[] = [];
  let serializedUncategorized: any[] = [];

  try {
    const folders = await prisma.galeriFolder.findMany({
      include: {
        photos: {
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { name: "asc" }
    });

    const uncategorized = await prisma.galeri.findMany({
      where: {
        folderId: null
      },
      orderBy: { createdAt: "desc" }
    });

    serializedFolders = folders.map(folder => ({
      ...folder,
      createdAt: safeIsoDate(folder.createdAt),
      updatedAt: safeIsoDate(folder.updatedAt),
      photos: folder.photos.map(photo => ({
        ...photo,
        createdAt: safeIsoDate(photo.createdAt),
        updatedAt: safeIsoDate(photo.updatedAt)
      }))
    }));

    serializedUncategorized = uncategorized.map(photo => ({
      ...photo,
      createdAt: safeIsoDate(photo.createdAt),
      updatedAt: safeIsoDate(photo.updatedAt)
    }));
  } catch (error) {
    console.error("Error fetching galeri data:", error);
  }

  return (
    <GaleriView 
      initialFolders={serializedFolders as any} 
      initialUncategorized={serializedUncategorized as any} 
      userRole={role} 
    />
  );
}
