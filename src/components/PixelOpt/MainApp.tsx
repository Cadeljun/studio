
"use client";

import React, { useState, useCallback } from 'react';
import { Play, RotateCcw, Download, CheckCircle2, Loader2, Wand2 } from 'lucide-react';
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
    quality: 80,
    format: 'image/webp',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const { toast } = useToast();

  const handleFilesAdded = useCallback((newFiles: File[]) => {
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleReset = () => {
    setFiles([]);
    setResults([]);
    setProgress(0);
  };

  const handleAutoOptimize = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    try {
      // Analyze the first image for recommendations
      const dataUri = await fileToDataUri(files[0]);
      const recommendation = await recommendCompressionSettings({ imageDataUri: dataUri });
      
      const formatMap: Record<string, CompressionOptions['format']> = {
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'webp': 'image/webp'
      };

      setOptions({
        quality: recommendation.recommendedQuality,
        format: formatMap[recommendation.recommendedFormat] || 'image/webp',
        maxWidth: recommendation.recommendedMaxWidth,
        maxHeight: recommendation.recommendedMaxHeight
      });

      toast({
        title: "AI Analysis Complete",
        description: recommendation.reasoning,
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "AI Analysis Failed",
        description: "Could not analyze the image for recommendations.",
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

    const newResults: ProcessedImage[] = [];
    
    for (let i = 0; i < files.length; i++) {
      try {
        const file = files[i];
        const res = await compressImage(file, options);
        newResults.push({
          name: file.name,
          originalSize: res.metrics.originalSize,
          compressedSize: res.metrics.compressedSize,
          psnr: res.metrics.psnr,
          ssim: res.metrics.ssim,
          ratio: res.metrics.ratio,
          dataUrl: res.dataUrl,
          blob: res.blob
        });
        setProgress(Math.round(((i + 1) / files.length) * 100));
      } catch (err) {
        console.error(`Failed to process ${files[i].name}`, err);
      }
    }

    setResults(newResults);
    setIsProcessing(false);
    toast({
      title: "Batch Processing Complete",
      description: `Successfully optimized ${newResults.length} images.`,
    });
  };

  const handleBulkDownload = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    results.forEach(res => {
      zip.file(`opt_${res.name}`, res.blob);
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
          <section className="space-y-4 animate-in fade-in slide-in-from-top-4">
            <div className="flex justify-between items-end">
              <h3 className="text-sm font-medium">Processing Batch...</h3>
              <span className="text-sm font-mono">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </section>
        )}

        {results.length > 0 && (
          <section className="space-y-4 animate-in fade-in slide-in-from-top-8">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-headline font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                3. Quality Reports
              </h2>
              <Button onClick={handleBulkDownload} variant="outline" size="sm" className="gap-2">
                <Download className="w-4 h-4" />
                Download All (ZIP)
              </Button>
            </div>
            <ResultsTable results={results} />
          </section>
        )}
      </div>

      <div className="lg:col-span-4 sticky top-8">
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
          <Button 
            className="w-full h-14 text-lg font-semibold shadow-lg shadow-primary/20 transition-transform active:scale-95" 
            size="lg"
            onClick={handleProcess}
            disabled={files.length === 0 || isProcessing}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Play className="mr-2 h-5 w-5 fill-current" />
                Process {files.length > 0 ? `${files.length} Images` : 'Batch'}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
