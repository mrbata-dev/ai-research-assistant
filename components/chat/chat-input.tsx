"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuCheckboxItem, DropdownMenuItem } from "@/components/ui/dropdown-menu";

interface ChatInputProps {
  onSendMessage: (content: string, options: { useRag: boolean; documentIds?: string[] }) => void;
  isLoading: boolean;
  availableDocuments: Array<{ id: string; name: string }>;
  disabled?: boolean;
}

export function ChatInput({ onSendMessage, isLoading, availableDocuments, disabled }: ChatInputProps) {
  const [content, setContent] = useState("");
  const [useRag, setUseRag] = useState(true);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [showDocSelector, setShowDocSelector] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || isLoading || disabled) return;
    onSendMessage(content.trim(), { useRag, documentIds: selectedDocs.length > 0 ? selectedDocs : undefined });
    setContent("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + "px";
    }
  }, [content]);

  const toggleDoc = (docId: string) => {
    setSelectedDocs(prev => prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full relative">
      <div className="flex items-end gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant={useRag ? "default" : "outline"}
              size="icon"
              className="h-10 w-10 flex-shrink-0"
              disabled={isLoading || availableDocuments.length === 0}
              title={useRag ? "RAG enabled" : "RAG disabled"}
            >
              <Paperclip className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={8}>
            <DropdownMenuCheckboxItem checked={useRag} onCheckedChange={setUseRag}>
              Use Document Context (RAG)
            </DropdownMenuCheckboxItem>
            {availableDocuments.length > 0 && (
              <DropdownMenuItem onClick={() => setShowDocSelector(!showDocSelector)}>
                Select Documents ({selectedDocs.length}/{availableDocuments.length})
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {showDocSelector && availableDocuments.length > 0 && (
          <div className="absolute bottom-full left-12 mb-2 bg-popover border rounded-lg shadow-lg p-2 min-w-[200px] max-h-40 overflow-y-auto z-10 animate-slide-up">
            {availableDocuments.map(doc => (
              <label key={doc.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-accent rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedDocs.includes(doc.id)}
                  onChange={() => toggleDoc(doc.id)}
                  className="rounded border-input"
                />
                <span className="text-sm truncate">{doc.name}</span>
              </label>
            ))}
            <div className="border-t my-1" />
            <button
              type="button"
              onClick={() => { setSelectedDocs([]); setShowDocSelector(false); }}
              className="w-full px-2 py-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              Clear selection
            </button>
          </div>
        )}

        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={content}
            onChange={e => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? "Generating response..." : "Ask a question..."}
            disabled={isLoading || disabled}
            rows={1}
            className="min-h-[44px] max-h-[200px] resize-none pr-12"
          />
          {content && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-2 bottom-2 h-6 w-6"
              onClick={() => setContent("")}
              disabled={isLoading}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        <Button type="submit" size="icon" className="h-10 w-10 flex-shrink-0" disabled={!content.trim() || isLoading || disabled}>
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {selectedDocs.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selectedDocs.map(docId => {
            const doc = availableDocuments.find(d => d.id === docId);
            return doc ? (
              <span key={docId} className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                {doc.name}
                <button type="button" onClick={() => toggleDoc(docId)} className="hover:text-primary/70">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : null;
          })}
        </div>
      )}
    </form>
  );
}
