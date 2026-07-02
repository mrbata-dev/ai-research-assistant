"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Message } from "@/app/types";
import { toast } from "@/app/hooks/use-toast";

interface UseChatOptions {
  chatId: string;
  onError?: (error: Error) => void;
}

interface UseChatReturn {
  messages: Message[];
  isLoading: boolean;
  isStreaming: boolean;
  streamingContent: string;
  streamingMessageId: string | undefined;
  sendMessage: (content: string, options: { useRag: boolean; documentIds?: string[] }) => Promise<void>;
  regenerateMessage: (messageId: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  clearChat: () => void;
}

export function useChat({ chatId, onError }: UseChatOptions): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [streamingMessageId, setStreamingMessageId] = useState<string>();
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    loadMessages();
  }, [chatId]);

  const loadMessages = async () => {
    try {
      const response = await fetch(`/api/chat/${chatId}`);
      if (response.ok) {
        const { chat } = await response.json();
        setMessages(chat.messages || []);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const sendMessage = useCallback(async (content: string, options: { useRag: boolean; documentIds?: string[] }) => {
    if (isLoading) return;

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      chatId,
      role: "USER",
      content,
      metadata: {},
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`/api/chat/${chatId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, ...options }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantMessageId: string | undefined;
      let fullContent = "";

      if (reader) {
        setIsStreaming(true);
        setStreamingContent("");

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            let data: any;
            try {
              data = JSON.parse(line.slice(6));
            } catch {
              continue;
            }
            switch (data.type) {
              case "user_message":
                setMessages(prev => prev.map(m => m.id === userMessage.id ? data.message : m));
                break;
              case "token":
                fullContent += data.content;
                setStreamingContent(fullContent);
                if (!assistantMessageId) {
                  assistantMessageId = `stream-${Date.now()}`;
                  setStreamingMessageId(assistantMessageId);
                }
                break;
              case "complete":
                setIsStreaming(false);
                setStreamingContent("");
                setStreamingMessageId(undefined);
                await loadMessages();
                break;
              case "error":
                throw new Error(data.error || "Generation failed");
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      const err = error instanceof Error ? error : new Error("Unknown error");
      onError?.(err);
      toast({ title: "Error", description: err.message, variant: "destructive" });
      setMessages(prev => prev.filter(m => m.id !== userMessage.id));
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      setStreamingContent("");
      setStreamingMessageId(undefined);
    }
  }, [chatId, isLoading, onError]);

  const regenerateMessage = useCallback(async (messageId: string) => {
    const messageIndex = messages.findIndex(m => m.id === messageId);
    const userMessage = messages.slice(0, messageIndex).reverse().find(m => m.role === "USER");
    if (!userMessage) return;
    setMessages(prev => prev.slice(0, messageIndex));
    await sendMessage(userMessage.content, { useRag: true });
  }, [messages, sendMessage]);

  const deleteMessage = useCallback(async (messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  useEffect(() => {
    return () => { abortControllerRef.current?.abort(); };
  }, []);

  return { messages, isLoading, isStreaming, streamingContent, streamingMessageId, sendMessage, regenerateMessage, deleteMessage, clearChat };
}
