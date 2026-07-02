import { env } from "@/lib/env";
import { Ollama } from "ollama";

const ollama = new Ollama({ host: env.OLLAMA_BASE_URL });

export async function* streamChatCompletion(
  messages: Array<{ role: string; content: string }>,
  options: { model?: string; temperature?: number; maxTokens?: number; systemPrompt?: string } = {}
): AsyncGenerator<string, void, unknown> {
  const { model = env.OLLAMA_CHAT_MODEL, temperature = 0.7, maxTokens = 4096, systemPrompt } = options;

  const formattedMessages = [
    ...(systemPrompt ? [{ role: "system" as const, content: systemPrompt }] : []),
    ...messages,
  ];

  try {
    const stream = await ollama.chat({
      model,
      messages: formattedMessages,
      stream: true,
      options: { temperature, num_predict: maxTokens },
    });

    for await (const chunk of stream) {
      if (chunk.message?.content) {
        yield chunk.message.content;
      }
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    if (msg.includes("not found") || msg.includes("pull")) {
      console.log(`[ollama] Pulling chat model "${model}"...`);
      await ollama.pull({ model, stream: false });
      const retryStream = await ollama.chat({
        model,
        messages: formattedMessages,
        stream: true,
        options: { temperature, num_predict: maxTokens },
      });
      for await (const chunk of retryStream) {
        if (chunk.message?.content) yield chunk.message.content;
      }
      return;
    }
    throw new Error(`Failed to generate response: ${msg}`);
  }
}

export async function chatCompletion(
  messages: Array<{ role: string; content: string }>,
  options: { model?: string; temperature?: number; maxTokens?: number; systemPrompt?: string } = {}
): Promise<string> {
  let fullResponse = "";
  for await (const token of streamChatCompletion(messages, options)) {
    fullResponse += token;
  }
  return fullResponse;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const embeddings = await generateEmbeddings([text]);
  return embeddings[0];
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  try {
    const response = await ollama.embed({ model: env.OLLAMA_EMBED_MODEL, input: texts });
    if (!response.embeddings || response.embeddings.length === 0) {
      throw new Error("Empty embeddings response");
    }
    return response.embeddings;
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    if (msg.includes("not found") || msg.includes("pull")) {
      console.log(`[ollama] Pulling embedding model "${env.OLLAMA_EMBED_MODEL}"...`);
      await ollama.pull({ model: env.OLLAMA_EMBED_MODEL, stream: false });
      const retry = await ollama.embed({ model: env.OLLAMA_EMBED_MODEL, input: texts });
      if (!retry.embeddings || retry.embeddings.length === 0) {
        throw new Error("Embedding model pulled but returned empty response");
      }
      return retry.embeddings;
    }
    throw new Error(`Failed to generate embedding: ${msg}`);
  }
}

export async function checkHealth(): Promise<{ ollama: boolean; models: string[] }> {
  try {
    const models = await ollama.list();
    const modelNames = models.models?.map(m => m.name) ?? [];
    return { ollama: true, models: modelNames };
  } catch {
    return { ollama: false, models: [] };
  }
}

export async function pullModel(modelName: string): Promise<void> {
  await ollama.pull({ model: modelName, stream: false });
}
