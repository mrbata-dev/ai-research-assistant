import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const modelSettingsSchema = z.object({
  defaultModel: z.string(),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().min(512).max(8192),
});

const ragSettingsSchema = z.object({
  retrievalTopK: z.number().min(1).max(20),
  retrievalThreshold: z.number().min(0).max(1),
  systemPrompt: z.string().nullable(),
});

const profileSchema = z.object({
  name: z.string().min(1).max(100),
});

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { section, data } = body;
    let updateData: any = {};

    switch (section) {
      case "model": {
        const parsed = modelSettingsSchema.safeParse(data);
        if (!parsed.success) return NextResponse.json({ error: "Invalid model settings" }, { status: 400 });
        updateData = parsed.data;
        break;
      }
      case "rag": {
        const parsed = ragSettingsSchema.safeParse(data);
        if (!parsed.success) return NextResponse.json({ error: "Invalid RAG settings" }, { status: 400 });
        updateData = parsed.data;
        break;
      }
      case "profile": {
        const parsed = profileSchema.safeParse(data);
        if (!parsed.success) return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
        await prisma.user.update({ where: { id: session.user.id }, data: { name: parsed.data.name } });
        return NextResponse.json({ success: true });
      }
      default:
        return NextResponse.json({ error: "Invalid section" }, { status: 400 });
    }

    await prisma.userSettings.upsert({
      where: { userId: session.user.id },
      update: updateData,
      create: { userId: session.user.id, ...updateData },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Settings update error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
