"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Play, RotateCcw, Download, CheckCircle2, Loader2, Wand2, XCircle, History, Save } from 'lucide-react';
import { Dropzone } from './Dropzone';
import { SettingsPanel } from './SettingsPanel';
import { ResultsTable, ProcessedImage } from './ResultsTable';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { compressImage, CompressionOptions, fileToDataUri } from '@/lib/image-utils';
import { recommendCompressionSettings } from '@/ai/flows/ai-recommended-compression-settings';
import JSZip from 'jszip';
import { useToast } from '@/hooks/use-toast';

// Real-world: Use a moving average for more stable time estimation
const EMA_ALPHA = 0.3; 

export default function MainApp() {
  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<CompressionOptions>({
    quality: 85,
    format: 'image/webp',
    skipIfLarger: true
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [estimatedTime, setEstimatedTime] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [avgTimePerFile, setAvgTimePerFile] = useState<number | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const { toast } = useToast();

  // Load state from localStorage on mount (Simulated Persistence)
  useEffect(() => {
    const saved = localStorage.getItem('pixelopt_last_batch');
    if (saved) {
      const { results: savedResults, options: savedOptions } = JSON.parse(saved);
      // We don't restore blobs (too big for localStorage), but we restore the metadata
      setResults(savedResults.map((r: any) => ({ ...r, blob: new Blob() })));
      setOptions(savedOptions);
    }
  }, []);

  // Keyboard Shortcuts: Pragmatic engineer workflow
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isProcessing && files.length > 0) handleProcess();
      }
      if (e.key === 'Escape' && isProcessing) handleCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProcessing, files.length, options]);

  const handleFilesAdded = useCallback((newFiles: File[]) => {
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
    localStorage.removeItem('pixelopt_last_batch');
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsProcessing(false);
      toast({ title: "Process Aborted", description: "Batch operation stopped by user." });
    }
  };

  const handleAutoOptimize = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    try {
      const dataUri = await fileToDataUri(files[0]);
      const recommendation = await recommendCompressionSettings({ imageDataUri: dataUri });
      
      const formatMap: Record<string, CompressionOptions['format']> = {
        'jpeg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp'
      };

      setOptions(prev => ({
        ...prev,
        quality: recommendation.recommendedQuality,
        format: formatMap[recommendation.recommendedFormat] || 'image/webp',
        maxWidth: recommendation.recommendedMaxWidth,
        maxHeight: recommendation.recommendedMaxHeight
      }));

      toast({ title: "AI Tuning Applied", description: recommendation.reasoning });
    } catch (error) {
      toast({ variant: "destructive", title: "AI Analysis Offline", description: "Falling back to manual settings." });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProcess = async () => {
    if (files.length === 0) return;
    
    setIsProcessing(true);
    setProgress(0);
    setResults([]);
    setAvgTimePerFile(null);
    
    abortControllerRef.current = new AbortController();
    const batchStartTime = Date.now();
    const currentResults: ProcessedImage[] = [];
    
    for (let i = 0; i < files.length; i++) {
      if (abortControllerRef.current.signal.aborted) break;

      const fileStartTime = Date.now();
      try {
        const file = files[i];
        const res = await compressImage(file, options, abortControllerRef.current.signal);
        
        const resultItem: ProcessedImage = {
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
        };
        currentResults.push(resultItem);

        // Update progress & smart ETA
        const currentProgress = Math.round(((i + 1) / files.length) * 100);
        setProgress(currentProgress);

        const duration = Date.now() - fileStartTime;
        setAvgTimePerFile(prev => {
          const nextAvg = prev === null ? duration : (EMA_ALPHA * duration + (1 - EMA_ALPHA) * prev);
          const remaining = (files.length - (i + 1)) * nextAvg;
          if (remaining > 1000) setEstimatedTime(`~${Math.ceil(remaining / 1000)}s remaining`);
          else setEstimatedTime(null);
          return nextAvg;
        });

      } catch (err: any) {
        if (err.name === 'AbortError') break;
        currentResults.push({
          name: files[i].name,
          originalSize: files[i].size,
          compressedSize: 0,
          psnr: 0, ssim: 0, ratio: 0, dataUrl: '', blob: new Blob(),
          status: 'error',
          errorMessage: err.message || 'Processing engine failure.'
        });
      }
    }

    setResults([...currentResults]);
    setIsProcessing(false);
    setEstimatedTime(null);
    
    if (!abortControllerRef.current.signal.aborted) {
      // Save state metadata for recovery (excluding binary blobs)
      const metadataOnly = currentResults.map(({ blob, dataUrl, ...rest }) => rest);
      localStorage.setItem('pixelopt_last_batch', JSON.stringify({ results: metadataOnly, options }));
      
      toast({ title: "Batch Finalized", description: `Successfully processed ${currentResults.length} items.` });
    }
  };

  const handleBulkDownload = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    const successful = results.filter(r => r.status !== 'error' && r.blob.size > 0);
    
    if (successful.length === 0) {
      toast({ variant: "destructive", title: "No Data to Export", description: "No valid compressed files were generated." });
      return;
    }

    successful.forEach(res => {
      const ext = options.format.split('/')[1];
      zip.file(`${res.name.split('.')[0]}_opt.${ext}`, res.blob);
    });

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixelopt_export_${Date.now()}.zip`;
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
              1. Staging Area
            </h2>
            {files.length > 0 && (
              <Button variant="ghost" size="sm" onClick={handleReset} className="text-destructive hover:text-destructive">
                Reset Queue
              </Button>
            )}
          </div>
          <Dropzone onFilesAdded={handleFilesAdded} files={files} onRemoveFile={handleRemoveFile} />
        </section>

        {isProcessing && (
          <section className="space-y-4 animate-in fade-in slide-in-from-top-4 bg-muted/30 p-4 rounded-xl border border-primary/20">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Processing...
                </h3>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black">{estimatedTime || 'Calibrating...'}</p>
              </div>
              <span className="text-lg font-mono font-black text-primary">{progress}%</span>
            </div>
            <Progress value={progress} className="h-3" />
            <Button variant="outline" size="sm" onClick={handleCancel} className="w-full text-destructive border-destructive/20 hover:bg-destructive/10">
              <XCircle className="w-4 h-4 mr-2" />
              Abort Operation
            </Button>
          </section>
        )}

        {results.length > 0 && (
          <section className="space-y-4 animate-in fade-in slide-in-from-top-8">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-headline font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                3. Quality Audit
              </h2>
              <Button onClick={handleBulkDownload} variant="default" size="sm" className="gap-2 shadow-lg shadow-primary/10">
                <Download className="w-4 h-4" />
                Download Optimized Archive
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
            2. Engine Rules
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
              className="w-full h-14 text-lg font-black shadow-xl shadow-primary/20 transition-all hover:translate-y-[-2px] active:translate-y-[1px]" 
              size="lg"
              onClick={handleProcess}
              disabled={files.length === 0 || isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Crunching Pixels...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-6 w-6 fill-current" />
                  Run Batch ({files.length})
                </>
              )}
            </Button>
            <div className="flex justify-center gap-4 text-[9px] uppercase tracking-widest font-black text-muted-foreground">
              <span>CTRL + ENTER to run</span>
              <span>ESC to cancel</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
