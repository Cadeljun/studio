
"use client";

import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatBytes, CompressionMetrics } from '@/lib/image-utils';

export interface ProcessedImage {
  name: string;
  originalSize: number;
  compressedSize: number;
  psnr: number;
  ssim: number;
  ratio: number;
  dataUrl: string;
  blob: Blob;
}

interface ResultsTableProps {
  results: ProcessedImage[];
}

export function ResultsTable({ results }: ResultsTableProps) {
  if (results.length === 0) return null;

  const getQualityBadge = (metric: 'psnr' | 'ssim', value: number) => {
    if (metric === 'psnr') {
      if (value > 40) return <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">Excellent</Badge>;
      if (value > 30) return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20">Good</Badge>;
      return <Badge variant="destructive">Poor</Badge>;
    } else {
      if (value > 0.95) return <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">Perfect</Badge>;
      if (value > 0.85) return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20">High</Badge>;
      return <Badge variant="destructive">Fair</Badge>;
    }
  };

  const handleDownloadSingle = (res: ProcessedImage) => {
    const a = document.createElement('a');
    a.href = res.dataUrl;
    a.download = `opt_${res.name}`;
    a.click();
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="font-semibold">Filename</TableHead>
              <TableHead className="font-semibold">Original</TableHead>
              <TableHead className="font-semibold">Compressed</TableHead>
              <TableHead className="font-semibold">Reduction</TableHead>
              <TableHead className="font-semibold text-center">PSNR (dB)</TableHead>
              <TableHead className="font-semibold text-center">SSIM</TableHead>
              <TableHead className="text-right font-semibold">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((res, idx) => (
              <TableRow key={idx} className="hover:bg-muted/20 transition-colors">
                <TableCell className="font-medium truncate max-w-[200px]" title={res.name}>
                  {res.name}
                </TableCell>
                <TableCell className="text-muted-foreground whitespace-nowrap">
                  {formatBytes(res.originalSize)}
                </TableCell>
                <TableCell className="font-medium whitespace-nowrap">
                  {formatBytes(res.compressedSize)}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <span className="text-emerald-600 font-bold">
                    {Math.round((1 - 1/res.ratio) * 100)}%
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-mono">{res.psnr.toFixed(2)}</span>
                    {getQualityBadge('psnr', res.psnr)}
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-mono">{res.ssim.toFixed(3)}</span>
                    {getQualityBadge('ssim', res.ssim)}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => handleDownloadSingle(res)}>
                    <Download className="w-4 h-4 mr-1" />
                    Save
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
