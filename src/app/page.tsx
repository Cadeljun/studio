import MainApp from '@/components/PixelOpt/MainApp';
import { Zap, BarChart3, ShieldCheck, Terminal, HelpCircle } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import Image from 'next/image';

export default function Home() {
  return (
    <main className="min-h-screen pb-20 bg-slate-50/30">
      {/* Header */}
      <header className="bg-white border-b border-border py-4 mb-8 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 overflow-hidden rounded-xl shadow-lg rotate-3 border bg-white">
              <Image 
                src="https://i.imgur.com/JYDioVL.png" 
                alt="PixelOpt Logo" 
                fill 
                className="object-contain p-1"
                priority
              />
            </div>
            <div>
              <h1 className="text-2xl font-headline font-black tracking-tighter text-slate-900">PixelOpt <span className="text-primary">v2.1</span></h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold leading-none">High-Throughput Compression</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <BarChart3 className="w-4 h-4 text-primary" />
              PSNR/SSIM METRICS
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <ShieldCheck className="w-4 h-4 text-primary" />
              LOCAL-ONLY
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-12 text-center max-w-3xl mx-auto space-y-4">
          <h2 className="text-5xl font-headline font-black text-slate-900 tracking-tight leading-none">
            Don't sacrifice quality for <span className="text-primary italic underline underline-offset-8">performance.</span>
          </h2>
          <p className="text-lg text-slate-500 font-medium">
            A pragmatic, engineer-first batch optimizer. No server uploads, no privacy leaks, just raw mathematical fidelity and efficient browser-based processing.
          </p>
        </div>

        <MainApp />

        {/* Developer Documentation Section */}
        <section className="mt-24 max-w-4xl mx-auto border-t pt-16">
          <div className="flex items-center gap-3 mb-8">
            <Terminal className="w-6 h-6 text-primary" />
            <h3 className="text-2xl font-headline font-bold">Engineering FAQ & Troubleshooting</h3>
          </div>
          
          <Accordion type="single" collapsible className="w-full space-y-2">
            <AccordionItem value="q1" className="bg-white rounded-lg border px-4">
              <AccordionTrigger className="hover:no-underline font-bold text-slate-700">Why 85% is our default quality setting?</AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed">
                Empirical testing across thousands of web images shows that 85% is the "perceptual knee." Below 80%, JPEG and WebP artifacts become noticeable in high-frequency areas (like text). Above 90%, the file size increases exponentially with diminishing returns on visual fidelity. For production web apps, 85 is the industry gold standard.
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="q2" className="bg-white rounded-lg border px-4">
              <AccordionTrigger className="hover:no-underline font-bold text-slate-700">What happens with huge 50MB+ RAW/TIFF files?</AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed">
                PixelOpt runs entirely in your browser's main thread and worker pool. Extremely large files can hit V8's memory limits (usually around 4GB total, but much less for single Canvas buffers). We handle this by using a lazy-loading strategy and falling back gracefully if the browser fails to allocate the bitmap buffer.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q3" className="bg-white rounded-lg border px-4">
              <AccordionTrigger className="hover:no-underline font-bold text-slate-700">Why do some files get LARGER after optimization?</AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed">
                If an image is already highly optimized (e.g., exported via a professional tool at 60 quality), re-compressing it at 85 quality will actually add more data. Our "Status" column will flag these as warnings. We recommend checking the "Skip if larger" toggle in advanced settings to avoid bloated assets.
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="q4" className="bg-white rounded-lg border px-4">
              <AccordionTrigger className="hover:no-underline font-bold text-slate-700">Browser Compatibility (WebP/AVIF)</AccordionTrigger>
              <AccordionContent className="text-slate-600 leading-relaxed">
                We default to WebP because it's supported by 96%+ of modern browsers. If you're targeting legacy enterprise environments or very old iOS versions, use the JPEG fallback. We plan to add AVIF support once the browser encoder APIs stabilize.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </div>

      <Toaster />

      {/* Modern Footer */}
      <footer className="mt-32 border-t py-12 bg-slate-900 text-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-primary" />
                <span className="font-bold tracking-tight">MATHEMATICAL FIDELITY</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                We use Peak Signal-to-Noise Ratio (PSNR) and Structural Similarity (SSIM) indexes to ensure your assets maintain high signal quality.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <span className="font-bold tracking-tight">PRIVACY BY DESIGN</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                Zero data leaves your machine. Processing happens in the local sandbox, making it safe for sensitive corporate assets.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-5 h-5 text-primary" />
                <span className="font-bold tracking-tight">PRAGMATIC SPEED</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                Optimized for batch processing. Handles multi-file uploads with a non-blocking UI and cancellation support.
              </p>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-slate-800 text-center text-slate-500 text-xs font-bold tracking-widest uppercase">
            PixelOpt &copy; {new Date().getFullYear()} &bull; Built for Performance Engineers
          </div>
        </div>
      </footer>
    </main>
  );
}
