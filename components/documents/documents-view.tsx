"use client";

import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentUpload } from "@/components/documents/document-upload";
import { DocumentList } from "@/components/documents/document-list";
import { Document } from "@/app/types";
import { toast } from "@/app/hooks/use-toast";
import { cn } from "@/lib/utils";

interface DocumentsViewProps {
  initialDocuments: Document[];
}

export function DocumentsView({ initialDocuments }: DocumentsViewProps) {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [isLoading, setIsLoading] = useState(false);

  const refreshDocuments = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/documents");
      if (response.ok) {
        const { documents: freshDocs } = await response.json();
        setDocuments(freshDocs);
      }
    } catch {
      toast({ title: "Failed to refresh", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (response.ok) {
      setDocuments(prev => prev.filter(d => d.id !== id));
    } else {
      throw new Error("Delete failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground">Manage your research documents</p>
        </div>
        <Button onClick={refreshDocuments} disabled={isLoading} variant="outline">
          <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Plus className="w-5 h-5" /> Upload
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <DocumentUpload onUploadComplete={refreshDocuments} />
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-2">
          <DocumentList documents={documents} isLoading={isLoading} onDelete={handleDelete} onRefresh={refreshDocuments} />
        </div>
      </div>
    </div>
  );
}
