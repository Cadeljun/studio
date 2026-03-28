
import MainApp from '@/components/PixelOpt/MainApp';
import { Camera, Image as ImageIcon, Zap, BarChart3, ShieldCheck } from 'lucide-react';
import { Toaster } from '@/components/ui/toaster';

export default function Home() {
  return (
    <main className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-white border-b border-border py-6 mb-12 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-primary p-2 rounded-xl shadow-md">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-headline font-bold tracking-tight text-primary">PixelOpt</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Web Performance Optimizer</p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <BarChart3 className="w-4 h-4" />
              PSNR/SSIM Metrics
            </div>
            <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <ShieldCheck className="w-4 h-4" />
              100% Client-Side
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="mb-12 text-center max-w-2xl mx-auto">
          <h2 className="text-4xl font-headline font-extrabold text-foreground mb-4">Professional Batch Image Compression</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Optimize your images for the web with granular quality control, AI recommendations, 
            and industry-standard reporting metrics like PSNR and SSIM.
          </p>
        </div>

        <MainApp />
      </div>

      <Toaster />

      {/* Footer Info */}
      <footer className="mt-32 border-t py-12 bg-white/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-sm text-muted-foreground">
            <div>
              <h4 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Precision Quality
              </h4>
              <p className="leading-relaxed">
                We use peak signal-to-noise ratio (PSNR) and structural similarity (SSIM) indexes 
                to ensure your images maintain visual fidelity while minimizing file size.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Privacy First
              </h4>
              <p className="leading-relaxed">
                All processing happens directly in your browser. Your images are never 
                uploaded to our servers, keeping your data private and processing lightning fast.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                AI Enhanced
              </h4>
              <p className="leading-relaxed">
                Leverage GenAI to analyze your specific image content and receive 
                tailored format and quality suggestions for the perfect balance.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
