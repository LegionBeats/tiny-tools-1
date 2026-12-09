import { describe, expect, it } from 'vitest';
import { buildSmartLinks } from './smartLinks';

const urls = (raw: string) => buildSmartLinks(raw).links.map((link) => link.url);
const DOC = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abc';

describe('buildSmartLinks', () => {
  it('turns a YouTube channel into a subscribe link', () => {
    expect(urls('youtube.com/@cheatcode/videos')).toEqual(['https://www.youtube.com/@cheatcode?sub_confirmation=1']);
    expect(urls('https://www.youtube.com/channel/UC123abc?view=1')).toEqual(['https://www.youtube.com/channel/UC123abc?sub_confirmation=1']);
  });
  it('asks for a channel when given a video', () => {
    expect(() => buildSmartLinks('https://www.youtube.com/watch?v=abc')).toThrow(/channel link/);
    expect(() => buildSmartLinks('https://youtu.be/abc')).toThrow(/channel link/);
  });
  it('makes copy, PDF, file and preview links for Google files', () => {
    expect(urls(`https://docs.google.com/document/d/${DOC}/edit?usp=sharing`)).toEqual([
      `https://docs.google.com/document/d/${DOC}/copy`,
      `https://docs.google.com/document/d/${DOC}/export?format=pdf`,
      `https://docs.google.com/document/d/${DOC}/export?format=docx`,
      `https://docs.google.com/document/d/${DOC}/preview`,
    ]);
    expect(urls(`https://docs.google.com/spreadsheets/d/${DOC}/edit#gid=0`)[2]).toBe(`https://docs.google.com/spreadsheets/d/${DOC}/export?format=xlsx`);
    expect(buildSmartLinks(`https://docs.google.com/presentation/d/${DOC}/edit`).service).toBe('Google Slides');
  });
  it('makes a direct download for a Drive file', () => {
    expect(urls(`https://drive.google.com/file/d/${DOC}/view?usp=sharing`)[0]).toBe(`https://drive.google.com/uc?export=download&id=${DOC}`);
    expect(() => buildSmartLinks('https://drive.google.com/drive/folders/abc')).toThrow();
  });
  it('switches Dropbox links to download while keeping their access key', () => {
    expect(urls('https://www.dropbox.com/scl/fi/abc/song.mp3?rlkey=xyz&dl=0')).toEqual([
      'https://www.dropbox.com/scl/fi/abc/song.mp3?rlkey=xyz&dl=1',
      'https://www.dropbox.com/scl/fi/abc/song.mp3?rlkey=xyz&raw=1',
    ]);
  });
  it('explains what it supports for anything else', () => {
    expect(() => buildSmartLinks('https://example.com')).toThrow(/No shortcut/);
    expect(() => buildSmartLinks('')).toThrow();
  });
});
