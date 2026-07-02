// src/lib/env.ts
// Type-safe environment variables with validation
// Uses Zod for runtime validation - fails fast on missing config

import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),

  // Auth
  NEXTAUTH_SECRET: z.string().min(32),
  NEXTAUTH_URL: z.string().url(),

  // Ollama
  OLLAMA_BASE_URL: z.string().url().default("http://localhost:11434"),
  // OLLAMA_CHAT_MODEL: z.string().default("nemotron3:ultra"),
  OLLAMA_CHAT_MODEL: z.string().default("llama3:latest"),
  OLLAMA_EMBED_MODEL: z.string().default("nomic-embed-text"),

  // LanceDB
  LANCEDB_URI: z.string().default("data/lancedb"),

  // App
  NEXT_PUBLIC_APP_NAME: z.string().default("AI Research Assistant"),
  NEXT_PUBLIC_MAX_FILE_SIZE: z.coerce.number().default(52428800),
});

export const env = envSchema.parse(process.env);

// Type helper for client-side env vars
export const clientEnv = {
  NEXT_PUBLIC_APP_NAME: env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_MAX_FILE_SIZE: env.NEXT_PUBLIC_MAX_FILE_SIZE,
} as const;
