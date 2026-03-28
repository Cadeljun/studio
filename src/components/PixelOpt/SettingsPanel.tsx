"use client";

import React from 'react';
import { Settings, Sparkles, SlidersHorizontal, Info } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CompressionOptions } from '@/lib/image-utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SettingsPanelProps {
  options: CompressionOptions;
  setOptions: (options: CompressionOptions) => void;
  onAutoOptimize?: () => void;
  isProcessing: boolean;
  canOptimize: boolean;
}

export function SettingsPanel({ options, setOptions, onAutoOptimize, isProcessing, canOptimize }: SettingsPanelProps) {
  return (
    <Card className="shadow-md border-border overflow-hidden">
      <CardHeader className="pb-4 bg-muted/20 border-b">
        <CardTitle className="text-lg font-headline flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Optimization Rules
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Label>Output Format</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>WebP offers the best compression-to-quality ratio. Use JPEG for compatibility with very old systems.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Select 
            value={options.format} 
            onValueChange={(val: any) => setOptions({ ...options, format: val })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image/webp">WebP (Highly Recommended)</SelectItem>
              <SelectItem value="image/jpeg">JPEG (Universal Support)</SelectItem>
              <SelectItem value="image/png">PNG (Lossless / Transparency)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
              Quality: {options.quality}%
            </Label>
            <span className="text-[10px] font-bold text-muted-foreground">
              {options.quality > 90 ? 'High Fidelity' : options.quality > 70 ? 'Optimal' : 'Compact'}
            </span>
          </div>
          <Slider
            value={[options.quality]}
            min={1}
            max={100}
            step={1}
            onValueChange={(val) => setOptions({ ...options, quality: val[0] })}
            className="py-2"
          />
          <p className="text-[10px] text-muted-foreground leading-tight italic">
            * 85% is usually the best balance between speed and artifacts.
          </p>
        </div>

        <div className="space-y-3">
          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Dimensions (Max)</Label>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Width (px)"
                value={options.maxWidth || ''}
                onChange={(e) => setOptions({ ...options, maxWidth: parseInt(e.target.value) || undefined })}
                className="h-9 font-mono"
              />
            </div>
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Height (px)"
                value={options.maxHeight || ''}
                onChange={(e) => setOptions({ ...options, maxHeight: parseInt(e.target.value) || undefined })}
                className="h-9 font-mono"
              />
            </div>
          </div>
        </div>

        {onAutoOptimize && (
          <Button 
            variant="secondary" 
            className="w-full flex items-center gap-2 group border-dashed border-2 hover:border-accent/50"
            onClick={onAutoOptimize}
            disabled={isProcessing || !canOptimize}
          >
            <Sparkles className="w-4 h-4 text-accent animate-pulse" />
            AI-Driven Tuning
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
