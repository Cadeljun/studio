/**
 * @fileOverview Core image processing utilities.
 * 
 * NOTE: These helpers avoid external heavy libraries (like sharp) because we're 
 * running 100% client-side. We rely on the Browser's Canvas API which is 
 * surprisingly performant but has quirks with memory and color profiles.
 */

export type CompressionMetrics = {
  originalSize: number;
  compressedSize: number;
  psnr: number;
  ssim: number;
  ratio: number;
  savedBytes: number;
  status: 'success' | 'warning' | 'error';
  errorMessage?: string;
  imageType?: 'photo' | 'graphic' | 'screenshot'; // Added for pragmatic reporting
};

export type CompressionOptions = {
  quality: number; // Default 85 - research shows this is the "knee" of the curve for web
  format: 'image/jpeg' | 'image/png' | 'image/webp';
  maxWidth?: number;
  maxHeight?: number;
  skipIfLarger?: boolean;
  preserveMetadata?: boolean; // Note: Canvas API usually strips EXIF, which is often a "feature" for web
};

/**
 * Standard byte formatter. 
 */
export function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export async function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error(`IO Error: Could not read ${file.name}. Possibly a permission issue or corrupted sector.`));
    reader.readAsDataURL(file);
  });
}

/**
 * Loads an image with a safety timeout. 
 * Real-world: Some browsers hang on huge or partially corrupted images.
 */
export async function loadImage(src: string, timeoutMs = 15000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      img.src = ''; 
      reject(new Error('Image decode timeout. The file might be too large for the browser to buffer safely.'));
    }, timeoutMs);

    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Browser decode failed. Likely a corrupted header or unsupported color profile (e.g. some CMYK JPEGs).'));
    };
    img.src = src;
  });
}

/**
 * Rudimentary content detection.
 * Logic: If it's a PNG and has few colors, it's likely a graphic/screenshot.
 */
function detectContent(img: HTMLImageElement, ctx: CanvasRenderingContext2D): 'photo' | 'graphic' | 'screenshot' {
  // We sample a small area to keep performance snappy
  try {
    const sample = ctx.getImageData(0, 0, Math.min(img.width, 100), Math.min(img.height, 100)).data;
    const uniqueColors = new Set();
    for (let i = 0; i < sample.length; i += 4) {
      uniqueColors.add(`${sample[i]},${sample[i+1]},${sample[i+2]}`);
      if (uniqueColors.size > 256) return 'photo';
    }
    return uniqueColors.size < 64 ? 'graphic' : 'screenshot';
  } catch (e) {
    return 'photo'; // Fallback to safe default
  }
}

/**
 * PSNR Calculation.
 */
export function calculatePSNR(original: Uint8ClampedArray, compressed: Uint8ClampedArray): number {
  let mse = 0;
  for (let i = 0; i < original.length; i++) {
    const diff = original[i] - compressed[i];
    mse += diff * diff;
  }
  mse /= original.length;
  if (mse === 0) return 100;
  return 10 * Math.log10((255 * 255) / mse);
}

/**
 * Simplified SSIM for web performance.
 */
export function calculateSSIM(original: Uint8ClampedArray, compressed: Uint8ClampedArray): number {
  const K1 = 0.01;
  const K2 = 0.03;
  const L = 255;
  const C1 = (K1 * L) ** 2;
  const C2 = (K2 * L) ** 2;

  let muX = 0, muY = 0;
  for (let i = 0; i < original.length; i++) {
    muX += original[i];
    muY += compressed[i];
  }
  muX /= original.length;
  muY /= original.length;

  let sigmaX2 = 0, sigmaY2 = 0, sigmaXY = 0;
  for (let i = 0; i < original.length; i++) {
    const x = original[i];
    const y = compressed[i];
    sigmaX2 += (x - muX) ** 2;
    sigmaY2 += (y - muY) ** 2;
    sigmaXY += (x - muX) * (y - muY);
  }
  sigmaX2 /= original.length - 1;
  sigmaY2 /= original.length - 1;
  sigmaXY /= original.length - 1;

  const ssim = ((2 * muX * muY + C1) * (2 * sigmaXY + C2)) /
               ((muX ** 2 + muY ** 2 + C1) * (sigmaX2 + sigmaY2 + C2));
               
  return Math.min(1, Math.max(0, ssim));
}

export async function compressImage(
  file: File,
  options: CompressionOptions,
  signal?: AbortSignal
): Promise<{ blob: Blob; metrics: CompressionMetrics; dataUrl: string }> {
  if (signal?.aborted) throw new Error('Abort: User cancelled process.');

  const originalDataUri = await fileToDataUri(file);
  const img = await loadImage(originalDataUri);

  let targetWidth = img.width;
  let targetHeight = img.height;

  // Aspect ratio scaling
  if (options.maxWidth && targetWidth > options.maxWidth) {
    targetHeight = Math.round((options.maxWidth / targetWidth) * targetHeight);
    targetWidth = options.maxWidth;
  }
  if (options.maxHeight && targetHeight > options.maxHeight) {
    targetWidth = Math.round((options.maxHeight / targetHeight) * targetWidth);
    targetHeight = options.maxHeight;
  }

  // Check for massive images that might crash the browser canvas (safari limit is ~16k)
  if (targetWidth > 16384 || targetHeight > 16384) {
    throw new Error('Image dimensions exceed browser hardware limits. Please downscale first.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas allocation failed. Memory might be low.');

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const imageType = detectContent(img, ctx);

  return new Promise((resolve, reject) => {
    const abortHandler = () => reject(new Error('Abort: Batch cancelled.'));
    signal?.addEventListener('abort', abortHandler);

    canvas.toBlob(
      async (blob) => {
        signal?.removeEventListener('abort', abortHandler);
        if (!blob) return reject(new Error('Encoder failure: Browser could not generate blob.'));
        
        const isLarger = blob.size > file.size;
        const compressedDataUrl = URL.createObjectURL(blob);
        
        let psnr = 0;
        let ssim = 0;

        try {
          // We only do deep analysis for images under 4k to keep the UI thread from locking up
          if (targetWidth * targetHeight < 4096 * 4096) {
            const compressedImg = await loadImage(compressedDataUrl);
            const originalPixels = ctx.getImageData(0, 0, targetWidth, targetHeight).data;
            
            const analysisCanvas = document.createElement('canvas');
            analysisCanvas.width = targetWidth;
            analysisCanvas.height = targetHeight;
            const aCtx = analysisCanvas.getContext('2d');
            aCtx?.drawImage(compressedImg, 0, 0);
            const compressedPixels = aCtx?.getImageData(0, 0, targetWidth, targetHeight).data;

            if (compressedPixels) {
              psnr = calculatePSNR(originalPixels, compressedPixels);
              ssim = calculateSSIM(originalPixels, compressedPixels);
            }
          }
        } catch (e) {
          console.warn('Fidelity analysis skipped for this frame (likely memory constraints).');
        }
        
        const metrics: CompressionMetrics = {
          originalSize: file.size,
          compressedSize: blob.size,
          psnr,
          ssim,
          ratio: file.size / blob.size,
          savedBytes: Math.max(0, file.size - blob.size),
          status: isLarger ? 'warning' : 'success',
          errorMessage: isLarger ? 'Growth detected: Compressed version is larger than source.' : undefined,
          imageType
        };

        resolve({ blob, metrics, dataUrl: compressedDataUrl });
      },
      options.format,
      options.quality / 100
    );
  });
}
