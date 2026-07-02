import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { SettingsView } from "@/components/settings/settings-view";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const settings = await prisma.userSettings.findUnique({ where: { userId: session.user.id } });

  return (
    <SettingsView
      initialSettings={settings ? {
        defaultModel: settings.defaultModel,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        retrievalTopK: settings.retrievalTopK,
        retrievalThreshold: settings.retrievalThreshold,
        systemPrompt: settings.systemPrompt,
      } : null}
      user={session.user as { name?: string | null; email: string; image?: string | null }}
    />
  );
}
