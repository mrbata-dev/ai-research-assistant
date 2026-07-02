import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { chunkDocument } from "@/lib/rag/chunker";
import { embedAndStoreChunks } from "@/lib/rag/embedder";
import { extractTextFromBuffer } from "@/lib/document-parser";

const MAX_FILE_SIZE = 52428800;

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where: any = { userId: session.user.id };
  if (status) where.status = status;

  const [documents, total] = await Promise.all([
    prisma.document.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, name: true, originalName: true, mimeType: true,
        size: true, status: true, pageCount: true, chunkCount: true,
        error: true, createdAt: true, updatedAt: true,
      },
    }),
    prisma.document.count({ where }),
  ]);

  return NextResponse.json({
    documents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "File too large" }, { status: 400 });

    const allowedTypes = [
      "application/pdf",
      "text/plain",
      "text/markdown",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!allowedTypes.includes(file.type)) return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });

    const document = await prisma.document.create({
      data: {
        userId: session.user.id,
        name: file.name,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        status: "PROCESSING",
      },
    });

    processDocumentAsync(document.id, file, session.user.id);

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    console.error("Document upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

async function processDocumentAsync(documentId: string, file: File, userId: string) {
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, pageCount } = await extractTextFromBuffer(buffer, file.type);

    if (!text || text.trim().length === 0) throw new Error("No text content extracted from document");

    const chunks = await chunkDocument(text, { documentId, userId, chunkSize: 1000, chunkOverlap: 200 });
    await embedAndStoreChunks(chunks, documentId, userId, progress => {
      console.log(`Embedding progress: ${progress.completed}/${progress.total}`);
    });

    await prisma.document.update({ where: { id: documentId }, data: { status: "COMPLETED", pageCount } });
  } catch (error) {
    console.error("Document processing error:", error);
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "FAILED", error: error instanceof Error ? error.message : "Unknown error" },
    });
  }
}
