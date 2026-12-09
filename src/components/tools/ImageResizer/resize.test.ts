import { describe, expect, it } from 'vitest';
import { layout, targetSize } from './resize';

const photo = { width: 1600, height: 900 };

describe('targetSize', () => {
  it('makes a square by cropping to the shorter side', () => {
    expect(targetSize(photo, 'square', 'crop', null, null)).toEqual({ width: 900, height: 900 });
  });
  it('makes a square around the whole picture when padding', () => {
    expect(targetSize(photo, 'square', 'pad', null, null)).toEqual({ width: 1600, height: 1600 });
  });
  it('makes 16:9 and 4:5 shapes', () => {
    expect(targetSize({ width: 1000, height: 1000 }, 'wide', 'crop', null, null)).toEqual({ width: 1000, height: 563 });
    expect(targetSize({ width: 1000, height: 1000 }, 'portrait', 'crop', null, null)).toEqual({ width: 800, height: 1000 });
  });
  it('shrinks to the longest side but never enlarges', () => {
    expect(targetSize(photo, 'original', 'crop', 800, null)).toEqual({ width: 800, height: 450 });
    expect(targetSize(photo, 'original', 'crop', 4000, null)).toEqual(photo);
  });
  it('uses an exact size as typed and rejects impossible ones', () => {
    expect(targetSize(photo, 'custom', 'crop', null, { width: 350, height: 180 })).toEqual({ width: 350, height: 180 });
    expect(() => targetSize(photo, 'custom', 'crop', null, { width: 0, height: 180 })).toThrow();
    expect(() => targetSize(photo, 'custom', 'crop', null, null)).toThrow();
  });
});

describe('layout', () => {
  it('crops the edges evenly without stretching', () => {
    const box = layout(photo, { width: 900, height: 900 }, 'crop');
    expect(box).toMatchObject({ sx: 350, sy: 0, sw: 900, sh: 900, dw: 900, dh: 900 });
  });
  it('fits the whole picture and centres it when padding', () => {
    const box = layout(photo, { width: 800, height: 800 }, 'pad');
    expect(box).toMatchObject({ sw: 1600, sh: 900, dx: 0, dy: 175, dw: 800, dh: 450 });
    expect(box.dw / box.dh).toBeCloseTo(photo.width / photo.height);
  });
});
