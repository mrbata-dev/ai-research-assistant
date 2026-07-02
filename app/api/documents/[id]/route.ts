import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteChunksByDocumentId } from "@/lib/lancedb";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  if (document.userId !== session.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await deleteChunksByDocumentId(document.id);
  await prisma.document.delete({ where: { id: document.id } });

  return NextResponse.json({ success: true });
}
