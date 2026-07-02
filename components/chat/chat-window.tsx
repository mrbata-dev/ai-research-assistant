"use client";

import { useRef, useEffect, useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageComponent } from "@/components/chat/message";
import { Message } from "@/app/types";

interface ChatWindowProps {
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  streamingMessageId?: string;
  onCopy?: (content: string) => void;
  onRegenerate?: (messageId: string) => void;
}

export function ChatWindow({ messages, isStreaming, streamingContent, streamingMessageId, onCopy, onRegenerate }: ChatWindowProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!hasScrolledRef.current) {
      scrollToBottom();
    }
  }, [messages, isStreaming, streamingContent, scrollToBottom]);

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-6">
        {messages.map(message => (
          <MessageComponent
            key={message.id}
            message={message}
            isStreaming={isStreaming && message.id === streamingMessageId}
            onCopy={onCopy}
            onRegenerate={onRegenerate}
          />
        ))}

        {isStreaming && streamingMessageId && !messages.find(m => m.id === streamingMessageId) && (
          <MessageComponent
            message={{
              id: streamingMessageId,
              chatId: "",
              role: "ASSISTANT",
              content: streamingContent,
              metadata: {},
              createdAt: new Date().toISOString(),
            }}
            isStreaming={true}
          />
        )}

        <div ref={messagesEndRef} />
      </div>
    </ScrollArea>
  );
}
