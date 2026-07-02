import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { DocumentsView } from "@/components/documents/documents-view";
import { Document } from "@/app/types";

export default async function DocumentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const documents = await prisma.document.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, originalName: true, mimeType: true,
      size: true, status: true, pageCount: true, chunkCount: true,
      error: true, createdAt: true, updatedAt: true,
    },
  });

  return (
    <DocumentsView
      initialDocuments={documents.map(d => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
      })) as Document[]}
    />
  );
}
