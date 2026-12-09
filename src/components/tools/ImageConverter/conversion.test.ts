import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES, pngFilename, validateDimensions, validateWebp } from './conversion';

describe('WebP conversion rules', () => {
  it('accepts WebP and rejects other formats', () => {
    expect(validateWebp({ name: 'art.webp', type: 'image/webp', size: 100 })).toBeNull();
    expect(validateWebp({ name: 'art.WEBP', type: '', size: 100 })).toBeNull();
    expect(validateWebp({ name: 'art.webp', type: 'image/jpeg', size: 100 })).toBe('Please choose a WebP image.');
  });
  it('rejects empty and oversized files', () => {
    expect(validateWebp({ name: 'art.webp', type: 'image/webp', size: 0 })).toContain('empty');
    expect(validateWebp({ name: 'art.webp', type: 'image/webp', size: MAX_FILE_BYTES + 1 })).toContain('20 MB');
    expect(validateWebp({ name: 'art.webp', type: 'image/webp', size: MAX_FILE_BYTES })).toBeNull();
  });
  it('limits decoded dimensions without resizing accepted images', () => {
    expect(validateDimensions(6000, 4000)).toBeNull();
    expect(validateDimensions(6001, 4000)).toContain('24 megapixels');
    expect(validateDimensions(0, 10)).not.toBeNull();
  });
  it('names the output PNG', () => {
    expect(pngFilename('cover.WEBP')).toBe('cover.png');
    expect(pngFilename('my.cover.webp')).toBe('my.cover.png');
  });
});
