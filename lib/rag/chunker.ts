import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export interface ChunkOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  separators?: string[];
  documentId?: string;
  userId?: string;
}

export interface DocumentChunk {
  content: string;
  chunkIndex: number;
  tokenCount: number;
  metadata: Record<string, unknown>;
}

export function createTextSplitter(options: ChunkOptions = {}) {
  const {
    chunkSize = 1000,
    chunkOverlap = 200,
    separators = ["\n\n", "\n", ". ", " ", ""],
  } = options;

  return new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators,
    lengthFunction: (text) => text.length,
  });
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export async function chunkDocument(
  content: string,
  options: ChunkOptions = {}
): Promise<DocumentChunk[]> {
  const splitter = createTextSplitter(options);
  const texts = await splitter.splitText(content);

  return texts.map((text, index) => ({
    content: text.trim(),
    chunkIndex: index,
    tokenCount: estimateTokens(text),
    metadata: {
      documentId: options.documentId,
      userId: options.userId,
    },
  }));
}

export async function chunkMarkdown(content: string, options: ChunkOptions = {}): Promise<DocumentChunk[]> {
  const markdownSeparators = [
    "\n## ",
    "\n### ",
    "\n#### ",
    "\n```",
    "\n\n",
    "\n",
    ". ",
    " ",
    "",
  ];

  const splitter = createTextSplitter({ ...options, separators: markdownSeparators });
  const texts = await splitter.splitText(content);

  return texts.map((text, index) => ({
    content: text.trim(),
    chunkIndex: index,
    tokenCount: estimateTokens(text),
    metadata: {
      documentId: options.documentId,
      userId: options.userId,
    },
  }));
}
