import { streamChatCompletion } from "@/lib/ollama";
import { retrieveChunks, assembleContext, RetrievalOptions } from "@/lib/rag/retriever";
import { prisma } from "@/lib/prisma";

export interface GenerationOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  retrievalOptions?: RetrievalOptions;
  systemPrompt?: string;
  chatId?: string;
}

export interface GenerationResult {
  stream: AsyncGenerator<string, void, unknown>;
  sources: Array<{ id: string; name: string; similarity: number }>;
  tokensUsed?: number;
}

function buildRagSystemPrompt(customPrompt?: string): string {
  const basePrompt = `You are an AI Research Assistant. Your role is to answer questions based on the provided context from the user's documents.

Guidelines:
1. Use ONLY the provided context to answer. If the context doesn't contain the answer, say so.
2. Cite sources using [Source X] format where X is the source number.
3. Be precise and concise. Avoid hallucination.
4. If asked about something not in the context, clearly state that the information is not available in the provided documents.
5. Synthesize information from multiple sources when relevant.

Context will be provided in the following format:
[Source 1: Document Name (relevance: XX%)]
Content...`;

  return customPrompt ? `${basePrompt}\n\nAdditional Instructions:\n${customPrompt}` : basePrompt;
}

export async function generateRagResponse(
  userMessage: string,
  userId: string,
  options: GenerationOptions = {}
): Promise<GenerationResult> {
  const {
    model,
    temperature = 0.7,
    maxTokens = 4096,
    retrievalOptions = {},
    systemPrompt,
    chatId,
  } = options;

  const chunks = await retrieveChunks(userMessage, userId, retrievalOptions);
  const { context, sources } = assembleContext(chunks);

  const messages = [
    { role: "system" as const, content: buildRagSystemPrompt(systemPrompt) },
    ...(context
      ? [{ role: "user" as const, content: `Context:\n${context}\n\nQuestion: ${userMessage}` }]
      : [{ role: "user" as const, content: userMessage }]),
  ];

  const stream = streamChatCompletion(messages, { model, temperature, maxTokens });

  if (chatId && chunks.length > 0) {
    prisma.message.updateMany({
      where: { chatId, role: "ASSISTANT", content: "" },
      data: { metadata: { sources } },
    }).catch(console.error);
  }

  return { stream, sources };
}

export async function generateGeneralResponse(
  messages: Array<{ role: string; content: string }>,
  options: { model?: string; temperature?: number; maxTokens?: number; systemPrompt?: string } = {}
): Promise<AsyncGenerator<string, void, unknown>> {
  const { model, temperature = 0.7, maxTokens = 4096, systemPrompt } = options;
  return streamChatCompletion(messages, { model, temperature, maxTokens, systemPrompt });
}

export function estimateConversationTokens(messages: Array<{ content: string }>): number {
  return messages.reduce((sum, m) => sum + Math.ceil(m.content.length / 4), 0);
}
