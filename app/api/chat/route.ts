import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const createChatSchema = z.object({
  title: z.string().min(1).max(200),
  model: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "30");

  const [chats, total] = await Promise.all([
    prisma.chat.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        messages: { take: 1, orderBy: { createdAt: "desc" }, select: { content: true, role: true, createdAt: true } },
        _count: { select: { messages: true } },
      },
    }),
    prisma.chat.count({ where: { userId: session.user.id } }),
  ]);

  return NextResponse.json({ chats, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = createChatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // const chat = await prisma.chat.create({
  //   data: { userId: session.user.id, title: parsed.data.title, model: parsed.data.model || "nemotron3:ultra" },
  // });
  const chat = await prisma.chat.create({
    data: {
      userId: session.user.id,
      title: parsed.data.title,
      model: parsed.data.model || env.OLLAMA_CHAT_MODEL,
    },
  });

  return NextResponse.json({ chat }, { status: 201 });
}
