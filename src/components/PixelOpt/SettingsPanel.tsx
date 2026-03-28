"use client";

import React from 'react';
import { Settings, Sparkles, SlidersHorizontal, Info, BookOpen } from 'lucide-react';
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
  
  const applyPreset = (preset: 'web' | 'photo' | 'lossless') => {
    switch(preset) {
      case 'web': setOptions({ ...options, quality: 85, format: 'image/webp' }); break;
      case 'photo': setOptions({ ...options, quality: 90, format: 'image/jpeg' }); break;
      case 'lossless': setOptions({ ...options, quality: 100, format: 'image/png' }); break;
    }
  };

  return (
    <Card className="shadow-xl border-border/60 overflow-hidden bg-white/50 backdrop-blur-sm">
      <CardHeader className="pb-4 bg-slate-50 border-b">
        <CardTitle className="text-base font-black flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-primary" />
            ENGINE CONFIG
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <BookOpen className="w-4 h-4 text-slate-400 hover:text-primary transition-colors" />
              </TooltipTrigger>
              <TooltipContent className="text-xs">
                Learn about these settings in the FAQ below.
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-6">
        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Quick Presets</Label>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" size="sm" className="text-[10px] h-7 font-bold" onClick={() => applyPreset('web')}>WEB</Button>
            <Button variant="outline" size="sm" className="text-[10px] h-7 font-bold" onClick={() => applyPreset('photo')}>PHOTO</Button>
            <Button variant="outline" size="sm" className="text-[10px] h-7 font-bold" onClick={() => applyPreset('lossless')}>SAFE</Button>
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Output Encoding</Label>
          <Select 
            value={options.format} 
            onValueChange={(val: any) => setOptions({ ...options, format: val })}
          >
            <SelectTrigger className="h-9 text-xs font-bold">
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image/webp">WEBP (Modern Standard)</SelectItem>
              <SelectItem value="image/jpeg">JPEG (Legacy Safe)</SelectItem>
              <SelectItem value="image/png">PNG (Lossless Backup)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Compression Level: {options.quality}%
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

        <div className="space-y-3">
          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Geometry Constraints</Label>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Max Width"
                value={options.maxWidth || ''}
                onChange={(e) => setOptions({ ...options, maxWidth: parseInt(e.target.value) || undefined })}
                className="h-8 text-xs font-mono font-bold"
              />
            </div>
            <div className="space-y-2">
              <Input
                type="number"
                placeholder="Max Height"
                value={options.maxHeight || ''}
                onChange={(e) => setOptions({ ...options, maxHeight: parseInt(e.target.value) || undefined })}
                className="h-8 text-xs font-mono font-bold"
              />
            </div>
          </div>
        </div>

        {onAutoOptimize && (
          <Button 
            variant="secondary" 
            className="w-full h-10 flex items-center gap-2 group border-dashed border-2 hover:border-accent/50 transition-all font-black text-xs"
            onClick={onAutoOptimize}
            disabled={isProcessing || !canOptimize}
          >
            <Sparkles className="w-3 h-3 text-accent animate-pulse" />
            AI TUNING (BETA)
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
