import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateRagResponse, generateGeneralResponse } from "@/lib/rag/generator";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const sendMessageSchema = z.object({
  content: z.string().min(1).max(50000),
  useRag: z.boolean().default(true),
  documentIds: z.array(z.string()).optional(),
  retrievalTopK: z.number().min(1).max(20).optional(),
  retrievalThreshold: z.number().min(0).max(1).optional(),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat || chat.userId !== session.user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { content, useRag, documentIds, retrievalTopK, retrievalThreshold } = parsed.data;

  const userMessage = await prisma.message.create({
    data: { chatId: chat.id, role: "USER", content },
  });

  const assistantMessage = await prisma.message.create({
    data: { chatId: chat.id, role: "ASSISTANT", content: "", metadata: { streaming: true } },
  });

  const settings = await prisma.userSettings.findUnique({ where: { userId: session.user.id } });
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let fullContent = "";
      let sources: any[] = [];

      try {
        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({ type: "user_message", message: userMessage })}\n\n`
        ));

        let result: any;
        if (useRag) {
          result = await generateRagResponse(content, session.user.id!, {
            model: chat.model,
            temperature: settings?.temperature ?? 0.7,
            maxTokens: settings?.maxTokens ?? 4096,
            retrievalOptions: {
              topK: retrievalTopK ?? settings?.retrievalTopK ?? 5,
              threshold: retrievalThreshold ?? settings?.retrievalThreshold ?? 0.7,
              documentIds,
            },
            systemPrompt: settings?.systemPrompt ?? undefined,
            chatId: chat.id,
          });
        } else {
          const messages = await prisma.message.findMany({
            where: { chatId: chat.id },
            orderBy: { createdAt: "asc" },
            take: 20,
          });
          result = {
            stream: await generateGeneralResponse(
              messages.map(m => ({ role: m.role.toLowerCase(), content: m.content })),
              {
                model: chat.model,
                temperature: settings?.temperature ?? 0.7,
                maxTokens: settings?.maxTokens ?? 4096,
                systemPrompt: settings?.systemPrompt ?? undefined,
              }
            ),
            sources: [],
          };
        }

        for await (const token of result.stream) {
          fullContent += token;
          controller.enqueue(encoder.encode(
            `data: ${JSON.stringify({ type: "token", content: token })}\n\n`
          ));
        }

        sources = result.sources;

        await prisma.message.update({
          where: { id: assistantMessage.id },
          data: { content: fullContent, metadata: { sources, streaming: false } },
        });

        await prisma.chat.update({ where: { id: chat.id }, data: { updatedAt: new Date() } });

        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({ type: "complete", messageId: assistantMessage.id, sources })}\n\n`
        ));
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : "Generation failed";
        console.error("Streaming error:", error);
        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({ type: "error", error: errMsg })}\n\n`
        ));
        await prisma.message.update({
          where: { id: assistantMessage.id },
          data: { content: "[Error generating response]", metadata: { error: true } },
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
