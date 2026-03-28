"use client";

import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Download, CheckCircle2, AlertCircle, Info, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatBytes } from '@/lib/image-utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export interface ProcessedImage {
  name: string;
  originalSize: number;
  compressedSize: number;
  psnr: number;
  ssim: number;
  ratio: number;
  dataUrl: string;
  blob: Blob;
  status: 'success' | 'warning' | 'error';
  errorMessage?: string;
}

interface ResultsTableProps {
  results: ProcessedImage[];
}

export function ResultsTable({ results }: ResultsTableProps) {
  if (results.length === 0) return null;

  const getQualityBadge = (metric: 'psnr' | 'ssim', value: number) => {
    if (metric === 'psnr') {
      if (value > 40) return <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600 text-[10px] h-4">Excellent</Badge>;
      if (value > 30) return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20 text-[10px] h-4">Good</Badge>;
      return <Badge variant="destructive" className="text-[10px] h-4">Low</Badge>;
    } else {
      if (value > 0.95) return <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600 text-[10px] h-4">Perfect</Badge>;
      if (value > 0.85) return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20 text-[10px] h-4">High</Badge>;
      return <Badge variant="destructive" className="text-[10px] h-4">Fair</Badge>;
    }
  };

  const handleDownloadSingle = (res: ProcessedImage) => {
    if (res.status === 'error') return;
    const a = document.createElement('a');
    a.href = res.dataUrl;
    a.download = `opt_${res.name}`;
    a.click();
  };

  const handlePreview = (res: ProcessedImage) => {
    if (res.status === 'error') return;
    window.open(res.dataUrl, '_blank');
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-bold text-xs">FILENAME</TableHead>
              <TableHead className="font-bold text-xs">SIZE</TableHead>
              <TableHead className="font-bold text-xs">REDUCTION</TableHead>
              <TableHead className="font-bold text-xs text-center">PSNR (dB)</TableHead>
              <TableHead className="font-bold text-xs text-center">SSIM</TableHead>
              <TableHead className="text-right font-bold text-xs">STATUS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((res, idx) => (
              <TableRow key={idx} className="hover:bg-muted/10 transition-colors">
                <TableCell className="font-medium truncate max-w-[180px]" title={res.name}>
                  <div className="flex flex-col">
                    <span className="truncate">{res.name}</span>
                    {res.status === 'error' && (
                      <span className="text-[10px] text-destructive font-bold">{res.errorMessage}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-xs whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground line-through">{formatBytes(res.originalSize)}</span>
                    <span className="font-bold">{res.status !== 'error' ? formatBytes(res.compressedSize) : '--'}</span>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {res.status !== 'error' ? (
                    <span className={res.ratio < 1 ? "text-amber-500 font-bold" : "text-emerald-600 font-bold"}>
                      {res.ratio > 0 ? `${Math.round((1 - 1/res.ratio) * 100)}%` : '--'}
                    </span>
                  ) : '--'}
                </TableCell>
                <TableCell className="text-center">
                  {res.status !== 'error' ? (
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-mono">{res.psnr.toFixed(2)}</span>
                      {getQualityBadge('psnr', res.psnr)}
                    </div>
                  ) : '--'}
                </TableCell>
                <TableCell className="text-center">
                  {res.status !== 'error' ? (
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] font-mono">{res.ssim.toFixed(3)}</span>
                      {getQualityBadge('ssim', res.ssim)}
                    </div>
                  ) : '--'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {res.status !== 'error' ? (
                      <>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handlePreview(res)} title="Preview in new tab">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleDownloadSingle(res)} title="Download individual file">
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    ) : (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="w-5 h-5 text-destructive cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{res.errorMessage || 'Unknown error'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    {res.status === 'warning' && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="w-5 h-5 text-amber-500 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Compressed file is larger than original. This often happens with already-optimized assets.</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
