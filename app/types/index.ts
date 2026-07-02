export interface Document {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  pageCount?: number | null;
  chunkCount: number;
  error?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  chatId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface Chat {
  id: string;
  userId: string;
  title: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  messages?: Message[];
  _count?: { messages: number };
}

export interface UserSettings {
  id: string;
  userId: string;
  defaultModel: string;
  temperature: number;
  maxTokens: number;
  retrievalTopK: number;
  retrievalThreshold: number;
  systemPrompt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Source {
  id: string;
  name: string;
  similarity: number;
}
