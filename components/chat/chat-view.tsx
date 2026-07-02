"use client";

import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWindow } from "@/components/chat/chat-window";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { Message } from "@/app/types";
import { useChat } from "@/app/hooks/use-chat";
import { cn } from "@/lib/utils";

interface ChatViewProps {
  initialChat: { id: string; title: string; model: string; updatedAt: string };
  initialMessages: Message[];
  availableDocuments: Array<{ id: string; name: string }>;
  defaultModel: string;
  defaultSettings: {
    temperature: number;
    maxTokens: number;
    retrievalTopK: number;
    retrievalThreshold: number;
    systemPrompt: string | null;
  } | null;
}

export function ChatView({ initialChat, initialMessages, availableDocuments, defaultModel, defaultSettings }: ChatViewProps) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(280);

  const chat = useChat({ chatId: initialChat.id, onError: error => console.error("Chat error:", error) });

  const handleNewChat = async () => {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Chat", model: defaultModel }),
      });
      if (response.ok) {
        const { chat: newChat } = await response.json();
        window.location.href = `/chat/${newChat.id}`;
      }
    } catch (error) {
      console.error("Failed to create chat:", error);
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      <div
        className={cn("flex flex-col border-r bg-card transition-all duration-200 overflow-hidden", showSidebar ? "min-w-[200px]" : "w-0 min-w-0")}
        style={{ width: showSidebar ? sidebarWidth : 0 }}
      >
        <ChatSidebar
          chats={[]}
          currentChatId={initialChat.id}
          onNewChat={handleNewChat}
          onSelectChat={id => { window.location.href = `/chat/${id}`; }}
        />
      </div>

      {showSidebar && (
        <div
          className="w-1 cursor-col-resize hover:bg-primary/20 transition-colors"
          onMouseDown={e => {
            const startX = e.clientX;
            const startWidth = sidebarWidth;
            const handleMouseMove = (e: MouseEvent) => setSidebarWidth(Math.max(200, Math.min(500, startWidth + (e.clientX - startX))));
            const handleMouseUp = () => {
              document.removeEventListener("mousemove", handleMouseMove);
              document.removeEventListener("mouseup", handleMouseUp);
            };
            document.addEventListener("mousemove", handleMouseMove);
            document.addEventListener("mouseup", handleMouseUp);
          }}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between h-16 px-4 border-b bg-background/95 backdrop-blur sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setShowSidebar(!showSidebar)}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </Button>
            <div>
              <h1 className="font-medium truncate max-w-[300px]">{initialChat.title}</h1>
              <p className="text-xs text-muted-foreground">{defaultModel}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleNewChat}>
            <Plus className="w-4 h-4 mr-2" /> New Chat
          </Button>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <ChatWindow
            messages={chat.messages}
            isStreaming={chat.isStreaming}
            streamingContent={chat.streamingContent}
            streamingMessageId={chat.streamingMessageId}
            onCopy={content => navigator.clipboard.writeText(content)}
            onRegenerate={chat.regenerateMessage}
          />
          {chat.isLoading && !chat.isStreaming && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}
        </div>

        <div className="border-t bg-background/95 backdrop-blur p-4">
          <ChatInput
            onSendMessage={chat.sendMessage}
            isLoading={chat.isLoading || chat.isStreaming}
            availableDocuments={availableDocuments}
          />
        </div>
      </div>
    </div>
  );
}
