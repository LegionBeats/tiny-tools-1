import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_FILE_BYTES, MIME_TYPES, convertImage, detectFormat, otherFormats, outputFilename, parseImageUrl, validateDimensions, validateFileSize } from './conversion';

describe('Image conversion rules', () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each(['JPG', 'PNG', 'WebP'] as const)('uses a white backdrop only for JPG when exporting %s', async (format) => {
    const actions: string[] = [];
    const context = {
      fillStyle: '',
      fillRect: () => actions.push('fill'),
      drawImage: () => actions.push('draw'),
    };
    vi.stubGlobal('Image', class {
      naturalWidth = 60;
      naturalHeight = 40;
      src = '';
      async decode() {}
    });
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => context,
        toBlob: (callback: (blob: Blob) => void, type: string) => callback(new Blob(['output'], { type })),
      }),
    });
    const file = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], 'transparent.png');
    const output = await convertImage(file, format);
    expect(output.type).toBe(MIME_TYPES[format]);
    expect(actions).toEqual(format === 'JPG' ? ['fill', 'draw'] : ['draw']);
    expect(context.fillStyle).toBe(format === 'JPG' ? '#ffffff' : '');
  });
  it('detects actual JPG, PNG and WebP bytes rather than trusting filenames', () => {
    expect(detectFormat(new Uint8Array([255, 216, 255]))).toBe('JPG');
    expect(detectFormat(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe('PNG');
    expect(detectFormat(new TextEncoder().encode('RIFF1234WEBP'))).toBe('WebP');
    expect(detectFormat(new TextEncoder().encode('<svg>'))).toBeNull();
    expect(detectFormat(new Uint8Array())).toBeNull();
  });
  it.each(['JPG', 'PNG', 'WebP'] as const)('offers only the two other formats for %s', (format) => {
    expect(otherFormats(format)).toHaveLength(2);
    expect(otherFormats(format)).not.toContain(format);
  });
  it('rejects empty and oversized files', () => {
    expect(validateFileSize(0)).toContain('empty');
    expect(validateFileSize(MAX_FILE_BYTES + 1)).toContain('20 MB');
    expect(validateFileSize(MAX_FILE_BYTES)).toBeNull();
  });
  it('limits decoded dimensions', () => {
    expect(validateDimensions(6000, 4000)).toBeNull();
    expect(validateDimensions(6001, 4000)).toContain('24 megapixels');
    expect(validateDimensions(0, 10)).not.toBeNull();
  });
  it('names each output with its requested format', () => {
    expect(outputFilename('cover.WEBP', 'JPG')).toBe('cover.jpg');
    expect(outputFilename('my.cover.jpeg', 'WebP')).toBe('my.cover.webp');
    expect(outputFilename('cover.jpg', 'PNG')).toBe('cover.png');
  });
  it('accepts direct web links and rejects unsafe or malformed schemes', () => {
    expect(parseImageUrl(' https://example.com/image.png ').href).toBe('https://example.com/image.png');
    expect(() => parseImageUrl('javascript:alert(1)')).toThrow();
    expect(() => parseImageUrl('file:///image.png')).toThrow();
    expect(() => parseImageUrl('https://user:password@example.com/image.png')).toThrow();
    expect(() => parseImageUrl('not a url')).toThrow();
  });
});
