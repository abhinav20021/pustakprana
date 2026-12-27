export type PageQualityStatus = 'good' | 'low-light' | 'blurry';

export interface PageQualityResult {
  sharpness: number;
  brightness: number;
  status: PageQualityStatus;
  label: string;
}

const SAMPLE_WIDTH = 160;
const SAMPLE_HEIGHT = 120;

let sharedCanvas: HTMLCanvasElement | null = null;

function getSharedCanvas(): HTMLCanvasElement {
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
    sharedCanvas.width = SAMPLE_WIDTH;
    sharedCanvas.height = SAMPLE_HEIGHT;
  }
  return sharedCanvas;
}

/**
 * Lightweight 3×3 Laplacian edge-variance sharpness + mean brightness check.
 * Inspired by living-textbook's client-side quality guard.
 */
export function assessImageDataQuality(img: ImageData): PageQualityResult {
  const { width: w, height: h, data } = img;
  const grey = new Float32Array(w * h);
  let brightnessSum = 0;

  for (let i = 0, j = 0; i < grey.length; i += 1, j += 4) {
    const g = data[j] * 0.299 + data[j + 1] * 0.587 + data[j + 2] * 0.114;
    grey[i] = g;
    brightnessSum += g;
  }

  const brightness = brightnessSum / Math.max(1, grey.length);

  let lapSum = 0;
  let lapSumSq = 0;
  let count = 0;

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      const lap =
        grey[idx - 1] + grey[idx + 1] + grey[idx - w] + grey[idx + w] - 4 * grey[idx];
      lapSum += lap;
      lapSumSq += lap * lap;
      count += 1;
    }
  }

  const meanLap = count > 0 ? lapSum / count : 0;
  const sharpness = Math.max(0, count > 0 ? lapSumSq / count - meanLap * meanLap : 0);

  if (brightness < 65) {
    return {
      sharpness: Math.round(sharpness * 10) / 10,
      brightness: Math.round(brightness),
      status: 'low-light',
      label: 'Low Light — Move closer to light',
    };
  }

  if (sharpness < 90) {
    return {
      sharpness: Math.round(sharpness * 10) / 10,
      brightness: Math.round(brightness),
      status: 'blurry',
      label: 'Slightly Blurry — Hold steady',
    };
  }

  return {
    sharpness: Math.round(sharpness * 10) / 10,
    brightness: Math.round(brightness),
    status: 'good',
    label: 'Sharp & Well-Lit • Ready',
  };
}

export function measureVideoQuality(video: HTMLVideoElement): PageQualityResult | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = getSharedCanvas();
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
  const imageData = ctx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
  return assessImageDataQuality(imageData);
}

export function measureDataUrlQuality(dataUrl: string): Promise<PageQualityResult | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = getSharedCanvas();
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
        resolve(assessImageDataQuality(ctx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT)));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}
