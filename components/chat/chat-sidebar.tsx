"use client";

import { useState } from "react";
import { Plus, MessageSquare, Trash2, MoreHorizontal, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface ChatSidebarProps {
  chats: Array<{
    id: string;
    title: string;
    updatedAt: string;
    messages?: Array<{ content: string; role: string }>;
  }>;
  currentChatId: string;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
}

export function ChatSidebar({ chats, currentChatId, onNewChat, onSelectChat }: ChatSidebarProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Delete this chat?")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/chat/${id}`, { method: "DELETE" });
    } catch (error) {
      console.error("Failed to delete chat:", error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold">Chats</h2>
        <Button variant="ghost" size="icon" onClick={onNewChat} aria-label="New chat">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {chats.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No chats yet</p>
              <p className="text-xs">Start a new conversation</p>
            </div>
          ) : (
            chats.map(chat => {
              const isActive = chat.id === currentChatId;
              const lastMessage = chat.messages?.[chat.messages.length - 1];
              const preview = lastMessage?.content?.slice(0, 50) || "New conversation";

              return (
                <div key={chat.id} className="group">
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    className={cn("w-full justify-start text-left gap-3 px-3 py-2", isActive && "bg-primary text-primary-foreground")}
                    onClick={() => onSelectChat(chat.id)}
                    disabled={deletingId === chat.id}
                  >
                    <MessageSquare className="w-4 h-4 flex-shrink-0" />
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-medium truncate">{chat.title}</p>
                      <p className="text-xs truncate opacity-70">{preview}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100" onClick={e => e.stopPropagation()}>
                          <MoreHorizontal className="w-3 h-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={e => handleDelete(chat.id, e)}
                          className="text-destructive focus:text-destructive"
                          disabled={deletingId === chat.id}
                        >
                          {deletingId === chat.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t">
        <p className="text-xs text-muted-foreground text-center">
          {chats.length} conversation{chats.length !== 1 ? "s" : ""}
        </p>
      </div>
    </div>
  );
}
