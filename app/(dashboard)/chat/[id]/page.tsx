import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";
import { Message } from "@/app/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) return <div>Loading...</div>;

  const chat = await prisma.chat.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!chat || chat.userId !== session.user.id) notFound();

  const documents = await prisma.document.findMany({
    where: { userId: session.user.id, status: "COMPLETED" },
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });

  const settings = await prisma.userSettings.findUnique({ where: { userId: session.user.id } });

  return (
    <ChatView
      initialChat={{ ...chat, updatedAt: chat.updatedAt.toISOString() }}
      initialMessages={chat.messages.map(m => ({ ...m, createdAt: m.createdAt.toISOString(), metadata: m.metadata as Record<string, unknown> | null })) as Message[]}
      availableDocuments={documents}
      defaultModel={chat.model}
      defaultSettings={settings ? { ...settings, systemPrompt: settings.systemPrompt ?? null } : null}
    />
  );
}
