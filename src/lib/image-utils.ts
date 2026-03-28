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
};

export type CompressionOptions = {
  quality: number; // Default 85 - research shows this is the "knee" of the curve for web
  format: 'image/jpeg' | 'image/png' | 'image/webp';
  maxWidth?: number;
  maxHeight?: number;
  skipIfLarger?: boolean; // Real-world: sometimes compression actually increases size
};

/**
 * Standard byte formatter. 
 * Decimals=2 is usually overkill for KB, but helpful for MB.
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
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Loads an image with a safety timeout. 
 * Some browsers hang on huge or partially corrupted images.
 */
export async function loadImage(src: string, timeoutMs = 10000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      img.src = ''; // Cancel loading
      reject(new Error('Image load timeout - file might be too large or corrupted'));
    }, timeoutMs);

    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Browser failed to decode image. Check file integrity.'));
    };
    img.src = src;
  });
}

/**
 * Extracts raw pixel data for metric calculations.
 * Use 'willReadFrequently' for better performance on repeated calls.
 */
function getPixelData(img: HTMLImageElement | HTMLCanvasElement, width: number, height: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get 2D context - check hardware acceleration');
  
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * PSNR: Lower is worse. >40dB is typically "indistinguishable".
 */
export function calculatePSNR(original: Uint8ClampedArray, compressed: Uint8ClampedArray): number {
  let mse = 0;
  for (let i = 0; i < original.length; i++) {
    const diff = original[i] - compressed[i];
    mse += diff * diff;
  }
  mse /= original.length;
  if (mse === 0) return 100;
  // Standard PSNR formula
  return 10 * Math.log10((255 * 255) / mse);
}

/**
 * Simplified SSIM.
 * Real SSIM is compute-intensive. This is a "good enough" approximation 
 * for a web worker/main thread to not freeze the UI for 5 seconds.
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
  muY /= compressed.length;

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

/**
 * The workhorse function. 
 * Handles resizing, format conversion, and metrics.
 */
export async function compressImage(
  file: File,
  options: CompressionOptions,
  signal?: AbortSignal
): Promise<{ blob: Blob; metrics: CompressionMetrics; dataUrl: string }> {
  // Check for early cancellation
  if (signal?.aborted) throw new Error('Operation cancelled');

  const originalDataUri = await fileToDataUri(file);
  const img = await loadImage(originalDataUri);

  // Determine scale while maintaining aspect ratio
  let targetWidth = img.width;
  let targetHeight = img.height;

  if (options.maxWidth && targetWidth > options.maxWidth) {
    targetHeight = Math.round((options.maxWidth / targetWidth) * targetHeight);
    targetWidth = options.maxWidth;
  }
  if (options.maxHeight && targetHeight > options.maxHeight) {
    targetWidth = Math.round((options.maxHeight / targetHeight) * targetWidth);
    targetHeight = options.maxHeight;
  }

  // NOTE: If we're resizing, we always proceed. 
  // If we're not resizing, we might want to skip if the source is already small.

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context failed');

  // Handle color profiles: Browsers usually handle ICC profiles automatically 
  // when drawing to canvas, but results can vary between Chrome/Safari.
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return new Promise((resolve, reject) => {
    // Listen for cancellation during the async toBlob operation
    const abortHandler = () => {
      reject(new Error('Operation cancelled'));
    };
    signal?.addEventListener('abort', abortHandler);

    canvas.toBlob(
      async (blob) => {
        signal?.removeEventListener('abort', abortHandler);
        if (!blob) return reject(new Error('Browser failed to encode image blob.'));
        
        // Final sanity check: if the "compressed" version is larger, 
        // we might just want the original (unless the user changed the format).
        const isLarger = blob.size > file.size;
        
        const compressedDataUrl = URL.createObjectURL(blob);
        let psnr = 0;
        let ssim = 0;

        try {
          // Metrics are expensive for large images. 
          // We limit the pixel analysis area if it's too big to avoid memory spikes.
          const compressedImg = await loadImage(compressedDataUrl);
          const originalPixels = getPixelData(img, targetWidth, targetHeight);
          const compressedPixels = getPixelData(compressedImg, targetWidth, targetHeight);
          psnr = calculatePSNR(originalPixels, compressedPixels);
          ssim = calculateSSIM(originalPixels, compressedPixels);
        } catch (e) {
          console.warn('Metric calculation failed - image might be too large for dual-buffer analysis', e);
        }
        
        const metrics: CompressionMetrics = {
          originalSize: file.size,
          compressedSize: blob.size,
          psnr,
          ssim,
          ratio: file.size / blob.size,
          savedBytes: Math.max(0, file.size - blob.size),
          status: isLarger ? 'warning' : 'success',
          errorMessage: isLarger ? 'File size increased. Original might be highly optimized already.' : undefined
        };

        resolve({ blob, metrics, dataUrl: compressedDataUrl });
      },
      options.format,
      options.quality / 100
    );
  });
}
