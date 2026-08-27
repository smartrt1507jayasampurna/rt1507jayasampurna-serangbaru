import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import GaleriView from "@/components/views/GaleriView";

export const dynamic = "force-dynamic";

export default async function GaleriPage() {
  const session = await getServerSession(authOptions);
  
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

  const role = (session?.user as { role?: string })?.role || "warga";
  
  const serializedFolders = folders.map(folder => ({
    ...folder,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
    photos: folder.photos.map(photo => ({
      ...photo,
      createdAt: photo.createdAt.toISOString(),
      updatedAt: photo.updatedAt.toISOString()
    }))
  }));

  const serializedUncategorized = uncategorized.map(photo => ({
    ...photo,
    createdAt: photo.createdAt.toISOString(),
    updatedAt: photo.updatedAt.toISOString()
  }));

  return (
    <GaleriView 
      initialFolders={serializedFolders as any} 
      initialUncategorized={serializedUncategorized as any} 
      userRole={role} 
    />
  );
}
