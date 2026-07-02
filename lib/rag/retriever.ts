import { searchSimilarChunks } from "@/lib/lancedb";
import { generateEmbedding } from "@/lib/ollama";
import { prisma } from "@/lib/prisma";

export interface RetrievalOptions {
  topK?: number;
  threshold?: number;
  documentIds?: string[];
  useQueryExpansion?: boolean;
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  content: string;
  similarity: number;
  metadata: Record<string, unknown>;
  documentName: string;
}

export async function retrieveChunks(
  query: string,
  userId: string,
  options: RetrievalOptions = {}
): Promise<RetrievedChunk[]> {
  const { topK = 5, threshold = 0.7, documentIds } = options;

  const queryVector = await generateEmbedding(query);

  const results = await searchSimilarChunks(queryVector, userId, {
    limit: topK * 2,
    threshold,
    documentIds,
  });

  const uniqueDocIds = [...new Set(results.map(r => r.documentId))];
  const documents = await prisma.document.findMany({
    where: { id: { in: uniqueDocIds } },
    select: { id: true, name: true },
  });
  const docNameMap = new Map(documents.map((d: { id: string; name: string }) => [d.id, d.name]));

  return results.slice(0, topK).map(r => ({
    id: r.id,
    documentId: r.documentId,
    content: r.content,
    similarity: (r as any).similarity,
    metadata: r.metadata,
    documentName: (docNameMap.get(r.documentId) ?? "Unknown Document") as string,
  }));
}

export function assembleContext(chunks: RetrievedChunk[]): {
  context: string;
  sources: Array<{ id: string; name: string; similarity: number }>;
} {
  if (chunks.length === 0) {
    return { context: "", sources: [] };
  }

  const contextParts = chunks.map((chunk, index) =>
    `[Source ${index + 1}: ${chunk.documentName} (relevance: ${(chunk.similarity * 100).toFixed(0)}%)]\n${chunk.content}`
  );

  const sources = chunks.map(chunk => ({
    id: chunk.documentId,
    name: chunk.documentName,
    similarity: chunk.similarity,
  }));

  return { context: contextParts.join("\n\n---\n\n"), sources };
}

export async function getUserDocuments(userId: string) {
  return prisma.document.findMany({
    where: { userId, status: "COMPLETED" },
    select: { id: true, name: true, chunkCount: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}
