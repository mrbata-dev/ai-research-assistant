import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function ChatPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id!;

  const userExists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!userExists) redirect("/login");

  let chat = await prisma.chat.findFirst({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });

  if (!chat) {
    chat = await prisma.chat.create({
      data: { userId, title: "New Chat" },
    });
  }

  redirect(`/chat/${chat.id}`);
}
