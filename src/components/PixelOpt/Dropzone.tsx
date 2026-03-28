
"use client";

import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface DropzoneProps {
  onFilesAdded: (files: File[]) => void;
  files: File[];
  onRemoveFile: (index: number) => void;
}

export function Dropzone({ onFilesAdded, files, onRemoveFile }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter(file => 
      file.type.startsWith('image/')
    );
    if (droppedFiles.length > 0) {
      onFilesAdded(droppedFiles);
    }
  }, [onFilesAdded]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).filter(file => 
        file.type.startsWith('image/')
      );
      onFilesAdded(selectedFiles);
    }
  }, [onFilesAdded]);

  return (
    <div className="space-y-4">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center min-h-[200px] cursor-pointer",
          isDragging ? "border-accent bg-accent/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
        )}
      >
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileInput}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
        <Upload className="w-10 h-10 text-muted-foreground mb-4" />
        <p className="text-lg font-medium text-foreground">Drag & drop images here</p>
        <p className="text-sm text-muted-foreground mt-1">Supports JPEG, PNG, WEBP, BMP, TIFF</p>
        <Button variant="outline" className="mt-4 pointer-events-none">
          Browse Files
        </Button>
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {files.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="relative group aspect-square border rounded-lg overflow-hidden bg-card">
              <div className="absolute top-1 right-1 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  size="icon" 
                  variant="destructive" 
                  className="h-6 w-6"
                  onClick={() => onRemoveFile(idx)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
              <div className="h-full w-full flex items-center justify-center p-2 bg-muted/20">
                <ImageIcon className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="absolute bottom-0 inset-x-0 bg-background/80 backdrop-blur-sm p-1">
                <p className="text-[10px] truncate text-center">{file.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
