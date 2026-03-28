"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Play, RotateCcw, Download, CheckCircle2, Loader2, Wand2, XCircle } from 'lucide-react';
import { Dropzone } from './Dropzone';
import { SettingsPanel } from './SettingsPanel';
import { ResultsTable, ProcessedImage } from './ResultsTable';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { compressImage, CompressionOptions, fileToDataUri } from '@/lib/image-utils';
import { recommendCompressionSettings } from '@/ai/flows/ai-recommended-compression-settings';
import JSZip from 'jszip';
import { useToast } from '@/hooks/use-toast';

export default function MainApp() {
  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<CompressionOptions>({
    quality: 85, // 85 is the industry sweet spot for web
    format: 'image/webp',
    skipIfLarger: true
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [estimatedTime, setEstimatedTime] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  
  // Real-world: Cancellation needs a ref to track the controller across renders
  const abortControllerRef = useRef<AbortController | null>(null);
  const { toast } = useToast();

  // Keyboard Shortcuts (Ctrl+Enter to process, Esc to cancel)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isProcessing && files.length > 0) handleProcess();
      }
      if (e.key === 'Escape' && isProcessing) {
        handleCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProcessing, files.length, options]);

  const handleFilesAdded = useCallback((newFiles: File[]) => {
    // Basic deduplication by name/size to prevent accidental double-uploads
    setFiles(prev => {
      const existing = new Set(prev.map(f => `${f.name}-${f.size}`));
      const unique = newFiles.filter(f => !existing.has(`${f.name}-${f.size}`));
      return [...prev, ...unique];
    });
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleReset = () => {
    setFiles([]);
    setResults([]);
    setProgress(0);
    setEstimatedTime(null);
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsProcessing(false);
      toast({
        title: "Process Cancelled",
        description: "Stopped batch operation.",
      });
    }
  };

  const handleAutoOptimize = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    try {
      // Analyze a representative image (the first one)
      const dataUri = await fileToDataUri(files[0]);
      const recommendation = await recommendCompressionSettings({ imageDataUri: dataUri });
      
      const formatMap: Record<string, CompressionOptions['format']> = {
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'webp': 'image/webp'
      };

      setOptions(prev => ({
        ...prev,
        quality: recommendation.recommendedQuality,
        format: formatMap[recommendation.recommendedFormat] || 'image/webp',
        maxWidth: recommendation.recommendedMaxWidth,
        maxHeight: recommendation.recommendedMaxHeight
      }));

      toast({
        title: "AI Analysis Applied",
        description: recommendation.reasoning,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "AI Analysis Failed",
        description: "Could not reach the AI service. Using manual settings.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProcess = async () => {
    if (files.length === 0) return;
    
    setIsProcessing(true);
    setProgress(0);
    setResults([]);
    
    abortControllerRef.current = new AbortController();
    const startTime = Date.now();
    const newResults: ProcessedImage[] = [];
    
    for (let i = 0; i < files.length; i++) {
      if (abortControllerRef.current.signal.aborted) break;

      try {
        const file = files[i];
        const res = await compressImage(file, options, abortControllerRef.current.signal);
        
        newResults.push({
          name: file.name,
          originalSize: res.metrics.originalSize,
          compressedSize: res.metrics.compressedSize,
          psnr: res.metrics.psnr,
          ssim: res.metrics.ssim,
          ratio: res.metrics.ratio,
          dataUrl: res.dataUrl,
          blob: res.blob,
          status: res.metrics.status,
          errorMessage: res.metrics.errorMessage
        });

        // Update progress and estimation
        const currentProgress = Math.round(((i + 1) / files.length) * 100);
        setProgress(currentProgress);

        // Simple time estimation based on elapsed time
        const elapsed = Date.now() - startTime;
        const avgTimePerFile = elapsed / (i + 1);
        const remainingFiles = files.length - (i + 1);
        const remainingMs = avgTimePerFile * remainingFiles;
        
        if (remainingMs > 1000) {
          setEstimatedTime(`${Math.ceil(remainingMs / 1000)}s remaining`);
        } else {
          setEstimatedTime(null);
        }

      } catch (err: any) {
        if (err.name === 'AbortError') break;
        console.error(`Failed to process ${files[i].name}`, err);
        newResults.push({
          name: files[i].name,
          originalSize: files[i].size,
          compressedSize: 0,
          psnr: 0,
          ssim: 0,
          ratio: 0,
          dataUrl: '',
          blob: new Blob(),
          status: 'error',
          errorMessage: err.message || 'Unknown processing error'
        });
      }
    }

    setResults(newResults);
    setIsProcessing(false);
    setEstimatedTime(null);
    
    if (!abortControllerRef.current.signal.aborted) {
      toast({
        title: "Batch Complete",
        description: `Processed ${newResults.length} images.`,
      });
    }
  };

  const handleBulkDownload = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    // Only add successful results to the zip
    const successful = results.filter(r => r.status !== 'error');
    
    successful.forEach(res => {
      // Real-world: Check if filename exists, or add prefix to avoid overwriting originals
      const prefix = options.format.split('/')[1];
      zip.file(`${prefix}_${res.name}`, res.blob);
    });

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixelopt_batch_${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-8">
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-headline font-semibold flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-accent" />
              1. Upload Images
            </h2>
            {files.length > 0 && (
              <Button variant="ghost" size="sm" onClick={handleReset} className="text-destructive hover:text-destructive">
                Clear All
              </Button>
            )}
          </div>
          <Dropzone 
            onFilesAdded={handleFilesAdded} 
            files={files} 
            onRemoveFile={handleRemoveFile} 
          />
        </section>

        {isProcessing && (
          <section className="space-y-4 animate-in fade-in slide-in-from-top-4 bg-muted/30 p-4 rounded-xl border">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">Processing Batch...</h3>
                <p className="text-xs text-muted-foreground">{estimatedTime || 'Calculating remaining time...'}</p>
              </div>
              <span className="text-sm font-mono font-bold text-primary">{progress}%</span>
            </div>
            <Progress value={progress} className="h-3" />
            <Button variant="outline" size="sm" onClick={handleCancel} className="w-full text-destructive">
              <XCircle className="w-4 h-4 mr-2" />
              Cancel Batch
            </Button>
          </section>
        )}

        {results.length > 0 && (
          <section className="space-y-4 animate-in fade-in slide-in-from-top-8">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-headline font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                3. Quality Reports
              </h2>
              <Button onClick={handleBulkDownload} variant="outline" size="sm" className="gap-2 border-primary/50 text-primary hover:bg-primary/5">
                <Download className="w-4 h-4" />
                Download Optimized (ZIP)
              </Button>
            </div>
            <ResultsTable results={results} />
          </section>
        )}
      </div>

      <div className="lg:col-span-4 sticky top-24">
        <div className="space-y-6">
          <h2 className="text-xl font-headline font-semibold flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            2. Configure & Run
          </h2>
          <SettingsPanel 
            options={options} 
            setOptions={setOptions} 
            onAutoOptimize={handleAutoOptimize}
            isProcessing={isProcessing}
            canOptimize={files.length > 0}
          />
          <div className="space-y-2">
            <Button 
              className="w-full h-14 text-lg font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-95" 
              size="lg"
              onClick={handleProcess}
              disabled={files.length === 0 || isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Optimizing...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-6 w-6 fill-current" />
                  Run Batch ({files.length})
                </>
              )}
            </Button>
            <p className="text-[10px] text-center text-muted-foreground uppercase tracking-wider font-semibold">
              Tip: Press <kbd className="bg-muted px-1 rounded">Ctrl</kbd>+<kbd className="bg-muted px-1 rounded">Enter</kbd> to start
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
