import { MAX_PIXELS, MIME_TYPES, decodeImage } from '../ImageConverter/conversion';
import type { ImageFormat } from '../ImageConverter/conversion';

export type Shape = 'original' | 'square' | 'wide' | 'portrait' | 'custom';
export type FitMode = 'crop' | 'pad';
export type Size = { width: number; height: number };
export const MAX_SIDE = 5000;
export const SHAPES: { id: Shape; label: string }[] = [
  { id: 'original', label: 'Same shape' },
  { id: 'square', label: 'Square 1:1' },
  { id: 'wide', label: 'Wide 16:9' },
  { id: 'portrait', label: 'Portrait 4:5' },
  { id: 'custom', label: 'Exact size' },
];
const RATIOS: Record<'square' | 'wide' | 'portrait', number> = { square: 1, wide: 16 / 9, portrait: 4 / 5 };

/** Output dimensions. Presets never enlarge the picture; an exact size is used as typed. */
export function targetSize(source: Size, shape: Shape, fit: FitMode, longestSide: number | null, custom: Size | null): Size {
  if (shape === 'custom') {
    const width = Math.round(custom?.width ?? 0);
    const height = Math.round(custom?.height ?? 0);
    if (!(width >= 1 && height >= 1 && width <= MAX_SIDE && height <= MAX_SIDE)) {
      throw new Error(`Enter a width and height between 1 and ${MAX_SIDE} pixels.`);
    }
    return { width, height };
  }
  const ratio = shape === 'original' ? source.width / source.height : RATIOS[shape];
  const sourceIsWider = source.width / source.height > ratio;
  // Crop: the largest box of that shape inside the picture. Pad: the smallest box around it.
  const useHeight = fit === 'crop' ? sourceIsWider : !sourceIsWider;
  let width = useHeight ? source.height * ratio : source.width;
  let height = useHeight ? source.height : source.width / ratio;
  let scale = 1;
  if (longestSide && longestSide > 0) scale = Math.min(scale, longestSide / Math.max(width, height));
  scale = Math.min(scale, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
  width *= scale;
  height *= scale;
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
}

export type Layout = { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number };

/** Where the picture lands in the output. Never stretches: crop trims the edges, pad leaves space around it. */
export function layout(source: Size, target: Size, fit: FitMode): Layout {
  if (fit === 'crop') {
    const scale = Math.max(target.width / source.width, target.height / source.height);
    const sw = target.width / scale;
    const sh = target.height / scale;
    return { sx: (source.width - sw) / 2, sy: (source.height - sh) / 2, sw, sh, dx: 0, dy: 0, dw: target.width, dh: target.height };
  }
  const scale = Math.min(target.width / source.width, target.height / source.height);
  const dw = source.width * scale;
  const dh = source.height * scale;
  return { sx: 0, sy: 0, sw: source.width, sh: source.height, dx: (target.width - dw) / 2, dy: (target.height - dh) / 2, dw, dh };
}

export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function resizedFilename(name: string, size: Size, format: ImageFormat): string {
  return `${name.replace(/\.(jpe?g|png|webp)$/i, '') || 'image'}-${size.width}x${size.height}.${format.toLowerCase()}`;
}

export type ResizeOptions = {
  shape: Shape; fit: FitMode; longestSide: number | null; custom: Size | null;
  format: ImageFormat; quality: number; maxBytes: number | null;
};
export type ResizeResult = { blob: Blob; size: Size; underLimit: boolean };

function draw(image: HTMLImageElement, target: Size, fit: FitMode, format: ImageFormat): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not resize this image. Please try another browser.');
  if (format === 'JPG') { context.fillStyle = '#ffffff'; context.fillRect(0, 0, target.width, target.height); }
  context.imageSmoothingQuality = 'high';
  const box = layout({ width: image.naturalWidth, height: image.naturalHeight }, target, fit);
  context.drawImage(image, box.sx, box.sy, box.sw, box.sh, box.dx, box.dy, box.dw, box.dh);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, format: ImageFormat, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((output) => {
      if (!output) reject(new Error('Could not resize this image. Please try another file.'));
      else if (output.type !== MIME_TYPES[format]) reject(new Error(`Your browser cannot create ${format} files. Please choose another format.`));
      else resolve(output);
    }, MIME_TYPES[format], quality);
  });
}

/** Browser only; call from an event handler. */
export async function resizeImage(file: File, options: ResizeOptions): Promise<ResizeResult> {
  const image = await decodeImage(file);
  const source = { width: image.naturalWidth, height: image.naturalHeight };
  let size = targetSize(source, options.shape, options.fit, options.longestSide, options.custom);
  let quality = options.quality;
  let blob = await encode(draw(image, size, options.fit, options.format), options.format, quality);
  const limit = options.maxBytes;
  if (limit) {
    // First give up a little quality, then (unless an exact size was asked for) a little size.
    if (options.format !== 'PNG') {
      const canvas = draw(image, size, options.fit, options.format);
      while (blob.size > limit && quality > 0.35) {
        quality = Math.max(0.35, quality - 0.1);
        blob = await encode(canvas, options.format, quality);
      }
    }
    while (blob.size > limit && options.shape !== 'custom' && Math.max(size.width, size.height) > 64) {
      size = { width: Math.max(1, Math.round(size.width * 0.85)), height: Math.max(1, Math.round(size.height * 0.85)) };
      blob = await encode(draw(image, size, options.fit, options.format), options.format, quality);
    }
  }
  return { blob, size, underLimit: !limit || blob.size <= limit };
}
