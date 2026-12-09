export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_PIXELS = 24_000_000;
export const FORMATS = ['JPG', 'PNG', 'WebP'] as const;
export type ImageFormat = (typeof FORMATS)[number];
export const MIME_TYPES: Record<ImageFormat, string> = { JPG: 'image/jpeg', PNG: 'image/png', WebP: 'image/webp' };

export function detectFormat(bytes: Uint8Array): ImageFormat | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPG';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)) return 'PNG';
  if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'WebP';
  return null;
}

export function validateFileSize(size: number): string | null {
  if (size === 0) return 'This file is empty. Please choose another image.';
  return size > MAX_FILE_BYTES ? 'Please choose an image smaller than 20 MB.' : null;
}

export function outputFilename(name: string, format: ImageFormat): string {
  return `${name.replace(/\.(jpe?g|png|webp)$/i, '') || 'converted-image'}.${format.toLowerCase()}`;
}

export function otherFormats(format: ImageFormat): ImageFormat[] {
  return FORMATS.filter((candidate) => candidate !== format);
}

export function validateDimensions(width: number, height: number): string | null {
  return width <= 0 || height <= 0 || width * height > MAX_PIXELS
    ? 'This image is too large to convert here. Please choose one under 24 megapixels.'
    : null;
}

export async function decodeImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try { await image.decode(); }
    catch { throw new Error('We couldn’t read this image. Please try another file.'); }
    const sizeError = validateDimensions(image.naturalWidth, image.naturalHeight);
    if (sizeError) throw new Error(sizeError);
    return image;
  } finally { URL.revokeObjectURL(url); }
}

export async function inspectImage(file: File): Promise<ImageFormat> {
  const error = validateFileSize(file.size);
  if (error) throw new Error(error);
  const format = detectFormat(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!format) throw new Error('Please choose a JPG, PNG, or WebP image.');
  await decodeImage(file);
  return format;
}

export async function convertImage(file: File, format: ImageFormat): Promise<Blob> {
  await inspectImage(file);
  const image = await decodeImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not convert this image. Please try another browser.');
  if (format === 'JPG') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((output) => output ? resolve(output) : reject(new Error('Could not convert this image. Please try another file.')), MIME_TYPES[format], 0.92);
  });
  if (blob.type !== MIME_TYPES[format]) throw new Error(`Your browser cannot create ${format} files. Please choose another format or browser.`);
  return blob;
}

export function parseImageUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw.trim()); }
  catch { throw new Error('Please paste a full image link starting with https://.'); }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Please use an http:// or https:// image link without login details.');
  }
  return url;
}

export async function fetchImage(raw: string, signal: AbortSignal): Promise<File> {
  const url = parseImageUrl(raw);
  let response: Response;
  try { response = await fetch(url.href, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); }
  catch (cause) {
    if (signal.aborted) throw cause;
    throw new Error('This website won’t let us load its image. Download it first, then use Choose image or drag and drop.');
  }
  if (!response.ok || !response.body) throw new Error('That image link isn’t available. Please try another link or choose a file.');
  const length = Number(response.headers.get('content-length'));
  if (length > MAX_FILE_BYTES) { await response.body.cancel(); throw new Error('Please choose an image smaller than 20 MB.'); }
  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FILE_BYTES) throw new Error('Please choose an image smaller than 20 MB.');
      chunks.push(new Uint8Array(value).buffer);
    }
  } finally { await reader.cancel(); reader.releaseLock(); }
  const filename = url.pathname.split('/').pop() || 'linked-image';
  return new File(chunks, filename, { type: response.headers.get('content-type') ?? '' });
}
