
"use client";

import React from 'react';
import { Settings, Sparkles, SlidersHorizontal } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CompressionOptions } from '@/lib/image-utils';

interface SettingsPanelProps {
  options: CompressionOptions;
  setOptions: (options: CompressionOptions) => void;
  onAutoOptimize?: () => void;
  isProcessing: boolean;
  canOptimize: boolean;
}

export function SettingsPanel({ options, setOptions, onAutoOptimize, isProcessing, canOptimize }: SettingsPanelProps) {
  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-headline flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Compression Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex justify-between">
            <Label>Target Format</Label>
          </div>
          <Select 
            value={options.format} 
            onValueChange={(val: any) => setOptions({ ...options, format: val })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image/jpeg">JPEG (Photo-friendly)</SelectItem>
              <SelectItem value="image/webp">WebP (Modern, efficient)</SelectItem>
              <SelectItem value="image/png">PNG (Lossless focus)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
              Quality: {options.quality}%
            </Label>
          </div>
          <Slider
            value={[options.quality]}
            min={1}
            max={100}
            step={1}
            onValueChange={(val) => setOptions({ ...options, quality: val[0] })}
            className="py-2"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-xs">Max Width (px)</Label>
            <Input
              type="number"
              placeholder="Original"
              value={options.maxWidth || ''}
              onChange={(e) => setOptions({ ...options, maxWidth: parseInt(e.target.value) || undefined })}
              className="h-9"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Max Height (px)</Label>
            <Input
              type="number"
              placeholder="Original"
              value={options.maxHeight || ''}
              onChange={(e) => setOptions({ ...options, maxHeight: parseInt(e.target.value) || undefined })}
              className="h-9"
            />
          </div>
        </div>

        {onAutoOptimize && (
          <Button 
            variant="secondary" 
            className="w-full flex items-center gap-2 group"
            onClick={onAutoOptimize}
            disabled={isProcessing || !canOptimize}
          >
            <Sparkles className="w-4 h-4 text-accent animate-pulse" />
            AI Smart Optimize
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
