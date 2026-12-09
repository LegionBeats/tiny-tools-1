export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_PIXELS = 24_000_000;

export function validateWebp(file: { name: string; type: string; size: number }): string | null {
  if (file.type !== 'image/webp' && !(file.type === '' && /\.webp$/i.test(file.name))) {
    return 'Please choose a WebP image.';
  }
  if (file.size === 0) return 'This file is empty. Please choose another image.';
  if (file.size > MAX_FILE_BYTES) return 'Please choose an image smaller than 20 MB.';
  return null;
}

export function pngFilename(name: string): string {
  return `${name.replace(/\.webp$/i, '') || 'converted-image'}.png`;
}

export function validateDimensions(width: number, height: number): string | null {
  return width <= 0 || height <= 0 || width * height > MAX_PIXELS
    ? 'This image is too large to convert here. Please choose one under 24 megapixels.'
    : null;
}

export async function convertWebp(file: File): Promise<Blob> {
  const error = validateWebp(file);
  if (error) throw new Error(error);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const sizeError = validateDimensions(image.naturalWidth, image.naturalHeight);
    if (sizeError) throw new Error(sizeError);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not convert this image. Please try another browser.');
    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create the PNG. Please try another image.')), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
