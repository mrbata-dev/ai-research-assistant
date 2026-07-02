"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/app/hooks/use-toast";

interface UploadProps {
  onUploadComplete?: () => void;
}

export function DocumentUpload({ onUploadComplete }: UploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    setIsUploading(true);

    for (const file of acceptedFiles) {
      try {
        setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
        const formData = new FormData();
        formData.append("file", file);

        const progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            const current = prev[file.name] ?? 0;
            if (current >= 90) return prev;
            return { ...prev, [file.name]: current + 10 };
          });
        }, 100);

        const response = await fetch("/api/documents", { method: "POST", body: formData });
        clearInterval(progressInterval);

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || "Upload failed");
        }

        setUploadProgress(prev => ({ ...prev, [file.name]: 100 }));
        toast({ title: "Upload successful", description: `${file.name} is being processed` });
      } catch (error) {
        toast({ title: "Upload failed", description: error instanceof Error ? error.message : "Unknown error", variant: "destructive" });
      }
    }

    setIsUploading(false);
    setUploadProgress({});
    onUploadComplete?.();
  }, [onUploadComplete]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "text/markdown": [".md", ".markdown"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    maxSize: 52428800,
    disabled: isUploading,
  });

  return (
    <Card className="border-dashed border-2 transition-colors" {...getRootProps()}>
      <input {...getInputProps()} />
      <CardContent className="py-12 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <Upload className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-lg font-semibold mb-1">
          {isDragActive ? "Drop files here" : "Drag & drop documents"}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {isDragActive ? "Release to upload" : "PDF, TXT, MD, DOCX up to 50MB each"}
        </p>
        <Button variant="outline" disabled={isUploading}>
          <FileText className="w-4 h-4 mr-2" />
          Browse Files
        </Button>

        {Object.keys(uploadProgress).length > 0 && (
          <div className="mt-6 space-y-3 text-left">
            {Object.entries(uploadProgress).map(([fileName, progress]) => (
              <div key={fileName} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="truncate">{fileName}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                {progress === 100 && <CheckCircle className="text-green-500 w-5 h-5" />}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
