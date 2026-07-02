"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Bot, User, Copy, Check, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Message } from "@/app/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MessageProps {
  message: Message;
  isStreaming?: boolean;
  onCopy?: (content: string) => void;
  onRegenerate?: (messageId: string) => void;
}

export function MessageComponent({ message, isStreaming, onCopy, onRegenerate }: MessageProps) {
  const [copied, setCopied] = useState(false);
  const sources = (message.metadata?.sources as any[]) || [];

  const handleCopy = () => {
    onCopy?.(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn("flex gap-3 group", message.role === "ASSISTANT" ? "items-start" : "justify-end")}>
      {message.role === "ASSISTANT" && (
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Bot className="w-4 h-4 text-primary" />
        </div>
      )}

      <div className={cn("max-w-[80%] w-full", message.role === "USER" ? "text-right" : "")}>
        <div className={cn(
          "inline-block px-4 py-2 rounded-2xl",
          message.role === "USER"
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-muted rounded-tl-sm"
        )}>
          {message.role === "ASSISTANT" && (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code: ({ children }) => (
                  <pre className="bg-muted/50 p-3 rounded-md overflow-x-auto text-sm"><code>{children}</code></pre>
                ),
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:no-underline">
                    {children}
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}

          {message.role === "USER" && (
            <p className="whitespace-pre-wrap">{message.content}</p>
          )}

          {isStreaming && message.role === "ASSISTANT" && (
            <span className="inline-block w-2 h-2 bg-current opacity-50 animate-pulse ml-1" />
          )}
        </div>

        <div className="flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
          </span>

          {message.role === "ASSISTANT" && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6 p-0">
                  <Copy className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleCopy}>
                  {copied ? (
                    <><Check className="w-4 h-4 mr-2 text-green-500" />Copied!</>
                  ) : (
                    <><Copy className="w-4 h-4 mr-2" />Copy</>
                  )}
                </DropdownMenuItem>
                {onRegenerate && (
                  <DropdownMenuItem onClick={() => onRegenerate(message.id)}>
                    <Loader2 className="w-4 h-4 mr-2" />Regenerate
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {sources.length > 0 && message.role === "ASSISTANT" && (
          <div className="mt-2">
            <details className="group/sources">
              <summary className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer">
                <FileText className="w-3 h-3" />
                Sources ({sources.length})
              </summary>
              <div className="mt-2 ml-4 space-y-1 border-l border-muted/50 pl-2">
                {sources.map((source: any) => (
                  <div key={source.id} className="text-xs text-muted-foreground">
                    <span className="font-medium">{source.name}</span>
                    <span className="ml-2">({(source.similarity * 100).toFixed(0)}% match)</span>
                  </div>
                ))}
              </div>
            </details>
          </div>
        )}
      </div>

      {message.role === "USER" && (
        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
