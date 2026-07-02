import { connect, Table, VectorQuery } from "@lancedb/lancedb";
import { env } from "@/lib/env";

const TABLE_NAME = "document_chunks";

let dbConnection: Awaited<ReturnType<typeof connect>> | null = null;

export async function getLanceDB() {
  if (!dbConnection) {
    dbConnection = await connect(env.LANCEDB_URI);
  }
  return dbConnection;
}

export interface DocumentChunkRecord {
  id: string;
  documentId: string;
  userId: string;
  content: string;
  vector: number[];
  chunkIndex: number;
  metadata: Record<string, unknown>;
  createdAt: number;
  [key: string]: unknown;
}

async function openTable(): Promise<Table | null> {
  const db = await getLanceDB();
  const tableNames = await db.tableNames();
  if (!tableNames.includes(TABLE_NAME)) return null;
  return db.openTable(TABLE_NAME);
}

export async function insertChunks(records: DocumentChunkRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await getLanceDB();
  const tableNames = await db.tableNames();
  if (!tableNames.includes(TABLE_NAME)) {
    await db.createTable(TABLE_NAME, records as any);
  } else {
    const table = await db.openTable(TABLE_NAME);
    await table.add(records as any);
  }
}

export async function searchSimilarChunks(
  queryVector: number[],
  userId: string,
  options: { limit?: number; threshold?: number; documentIds?: string[] } = {}
): Promise<DocumentChunkRecord[]> {
  const table = await openTable();
  if (!table) return [];

  const { limit = 10, threshold = 0.7, documentIds } = options;

  let query: VectorQuery = table
    .vectorSearch(queryVector)
    .limit(limit)
    .distanceType("cosine");

  query = query.where(`userId = '${userId}'`);

  if (documentIds && documentIds.length > 0) {
    const idsList = documentIds.map(id => `'${id}'`).join(", ");
    query = query.where(`documentId IN (${idsList})`);
  }

  const results = await query.toArray();

  return results
    .map((r: any) => ({
      ...r,
      similarity: 1 - (r._distance ?? 1),
    } as DocumentChunkRecord & { similarity: number }))
    .filter((r: any) => r.similarity >= threshold)
    .sort((a: any, b: any) => b.similarity - a.similarity);
}

export async function deleteChunksByDocumentId(documentId: string): Promise<void> {
  const table = await openTable();
  if (!table) return;
  await table.delete(`documentId = '${documentId}'`);
}

export async function deleteChunksByUserId(userId: string): Promise<void> {
  const table = await openTable();
  if (!table) return;
  await table.delete(`userId = '${userId}'`);
}

export async function getTableStats(): Promise<{ totalRows: number }> {
  const table = await openTable();
  if (!table) return { totalRows: 0 };
  const count = await table.countRows();
  return { totalRows: count };
}
