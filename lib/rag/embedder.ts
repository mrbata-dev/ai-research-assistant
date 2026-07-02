import { generateEmbeddings } from "@/lib/ollama";
import { DocumentChunk } from "@/lib/rag/chunker";
import { insertChunks, DocumentChunkRecord } from "@/lib/lancedb";
import { prisma } from "@/lib/prisma";

export interface EmbeddingProgress {
  total: number;
  completed: number;
  failed: number;
  currentChunk?: string;
}

export type ProgressCallback = (progress: EmbeddingProgress) => void;

export async function embedAndStoreChunks(
  chunks: DocumentChunk[],
  documentId: string,
  userId: string,
  onProgress?: ProgressCallback
): Promise<{ success: number; failed: number }> {
  const total = chunks.length;
  let completed = 0;
  let failed = 0;
  const batchSize = 10;

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const texts = batch.map(c => c.content);

    try {
      const embeddings = await generateEmbeddings(texts);

      const records: DocumentChunkRecord[] = batch.map((chunk, index) => ({
        id: crypto.randomUUID(),
        documentId,
        userId,
        content: chunk.content,
        vector: embeddings[index],
        chunkIndex: chunk.chunkIndex,
        metadata: chunk.metadata,
        createdAt: Date.now(),
      }));

      await insertChunks(records);
      completed += batch.length;
    } catch (error) {
      console.error(`Failed to embed batch ${i}:`, error);
      failed += batch.length;
    }

    onProgress?.({
      total,
      completed,
      failed,
      currentChunk: batch[0]?.content.substring(0, 100),
    });
  }

  await prisma.document.update({
    where: { id: documentId },
    data: { chunkCount: completed },
  });

  return { success: completed, failed };
}

export async function reEmbedChunk(
  chunkId: string,
  content: string,
  documentId: string,
  userId: string
): Promise<number[]> {
  const { generateEmbedding } = await import("@/lib/ollama");
  return generateEmbedding(content);
}
