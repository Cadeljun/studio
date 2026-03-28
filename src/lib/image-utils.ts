
export type CompressionMetrics = {
  originalSize: number;
  compressedSize: number;
  psnr: number;
  ssim: number;
  ratio: number;
  savedBytes: number;
};

export async function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function getPixelData(img: HTMLImageElement | HTMLCanvasElement, width: number, height: number): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get canvas context');
  ctx.drawImage(img, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * Calculates Peak Signal-to-Noise Ratio (PSNR)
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
 * Calculates a simplified Structural Similarity Index (SSIM)
 * For performance, we use a basic implementation that compares variance and covariance in blocks
 */
export function calculateSSIM(original: Uint8ClampedArray, compressed: Uint8ClampedArray): number {
  // Constants for SSIM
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

export type CompressionOptions = {
  quality: number;
  format: 'image/jpeg' | 'image/png' | 'image/webp';
  maxWidth?: number;
  maxHeight?: number;
};

export async function compressImage(
  file: File,
  options: CompressionOptions
): Promise<{ blob: Blob; metrics: CompressionMetrics; dataUrl: string }> {
  const originalDataUri = await fileToDataUri(file);
  const img = await loadImage(originalDataUri);

  let targetWidth = img.width;
  let targetHeight = img.height;

  if (options.maxWidth && targetWidth > options.maxWidth) {
    targetHeight = (options.maxWidth / targetWidth) * targetHeight;
    targetWidth = options.maxWidth;
  }
  if (options.maxHeight && targetHeight > options.maxHeight) {
    targetWidth = (options.maxHeight / targetHeight) * targetWidth;
    targetHeight = options.maxHeight;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context failed');

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) return reject(new Error('Compression failed'));
        
        const compressedDataUrl = URL.createObjectURL(blob);
        const compressedImg = await loadImage(compressedDataUrl);

        const originalPixels = getPixelData(img, targetWidth, targetHeight);
        const compressedPixels = getPixelData(compressedImg, targetWidth, targetHeight);

        const psnr = calculatePSNR(originalPixels, compressedPixels);
        const ssim = calculateSSIM(originalPixels, compressedPixels);
        
        const metrics: CompressionMetrics = {
          originalSize: file.size,
          compressedSize: blob.size,
          psnr,
          ssim,
          ratio: file.size / blob.size,
          savedBytes: Math.max(0, file.size - blob.size),
        };

        resolve({ blob, metrics, dataUrl: compressedDataUrl });
      },
      options.format,
      options.quality / 100
    );
  });
}

export function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
