import { useEffect, useRef, useState } from 'react';
import { useHydrated } from '@tanstack/react-router';
import { ToolCard } from '../ToolCard';
import { downloadBlob } from '../download';
import { FORMATS, decodeImage, inspectImage } from '../ImageConverter/conversion';
import type { ImageFormat } from '../ImageConverter/conversion';
import { SHAPES, formatBytes, resizeImage, resizedFilename } from './resize';
import type { FitMode, Shape, Size } from './resize';

type Source = { file: File; format: ImageFormat; url: string; size: Size };
type Result = { blob: Blob; filename: string; url: string; size: Size; underLimit: boolean };

const buttonClass = 'w-full neu-extruded-sm rounded-2xl px-4 py-3 text-base font-semibold text-[#6C63FF] hover:-translate-y-0.5 active:translate-y-0.5 transition-transform focus-visible:ring-2 focus-visible:ring-[#6C63FF] disabled:opacity-50 disabled:transform-none';
const inputClass = 'neu-inset-sm rounded-2xl px-4 py-3 w-full min-w-0 bg-transparent text-base focus-visible:ring-2 focus-visible:ring-[#6C63FF]';
const labelClass = 'block text-sm font-semibold mb-2';
const chipClass = (active: boolean) => `rounded-2xl px-4 py-2 text-sm font-semibold transition-transform focus-visible:ring-2 focus-visible:ring-[#6C63FF] ${active ? 'neu-inset-sm text-[#6C63FF]' : 'neu-extruded-sm text-[#3D4852] hover:-translate-y-0.5'}`;

export function ImageResizer() {
  const hydrated = useHydrated();
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [shape, setShape] = useState<Shape>('original');
  const [fit, setFit] = useState<FitMode>('crop');
  const [longest, setLongest] = useState('');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [format, setFormat] = useState<ImageFormat>('JPG');
  const [quality, setQuality] = useState(80);
  const [maxKb, setMaxKb] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [dragging, setDragging] = useState(false);
  const version = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => { version.current += 1; }, []);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  async function selectFile(file: File | undefined) {
    if (!file) return;
    const current = ++version.current;
    setSource(null); setResult(null); setError(''); setBusy('Checking image…');
    try {
      const detected = await inspectImage(file);
      const image = await decodeImage(file);
      if (current !== version.current) return;
      setFormat(detected);
      setSource({ file, format: detected, url: URL.createObjectURL(file), size: { width: image.naturalWidth, height: image.naturalHeight } });
    } catch (cause) { if (current === version.current) setError(cause instanceof Error ? cause.message : 'Could not read this image.'); }
    finally { if (current === version.current) setBusy(''); }
  }

  async function run() {
    if (!source) return;
    const current = ++version.current;
    setBusy('Working on your image…'); setError(''); setResult(null);
    try {
      const limit = Number(maxKb);
      const output = await resizeImage(source.file, {
        shape, fit, format, quality: quality / 100,
        longestSide: Number(longest) > 0 ? Number(longest) : null,
        custom: shape === 'custom' ? { width: Number(width), height: Number(height) } : null,
        maxBytes: limit > 0 ? limit * 1024 : null,
      });
      if (current !== version.current) return;
      setResult({ ...output, filename: resizedFilename(source.file.name, output.size, format), url: URL.createObjectURL(output.blob) });
    } catch (cause) { if (current === version.current) setError(cause instanceof Error ? cause.message : 'Could not resize this image.'); }
    finally { if (current === version.current) setBusy(''); }
  }

  const reshaping = shape !== 'original';
  const saved = source && result ? Math.round((1 - result.blob.size / source.file.size) * 100) : 0;
  return (
    <ToolCard title="Image Resizer & Compressor" subtitle="Make an image smaller for upload limits, or reshape it into a square, 16:9, 4:5, or any exact size — without stretching it.">
      <div className="space-y-5">
        <div data-testid="resizer-dropzone" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={(event) => {
          event.preventDefault(); setDragging(false);
          if (event.dataTransfer.files.length > 1) { setError('Please drop one image at a time.'); return; }
          void selectFile(event.dataTransfer.files[0]);
        }} className={`neu-inset-sm rounded-2xl p-5 text-center space-y-3 ${dragging ? 'ring-2 ring-[#6C63FF]' : ''}`}>
          <p className="font-semibold">{dragging ? 'Drop your image here' : 'Drag and drop your image here'}</p>
          <button type="button" disabled={!hydrated} onClick={() => input.current?.click()} className={buttonClass}>Choose image to resize</button>
          <input ref={input} aria-label="Image to resize" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={!hydrated} onChange={(event) => { void selectFile(event.target.files?.[0]); event.target.value = ''; }} className="sr-only" tabIndex={-1} />
          <p className="text-sm text-[#6B7280]">JPG, PNG, or WebP · Up to 20 MB and 24 megapixels</p>
        </div>
        {busy && <p role="status" className="text-sm">{busy}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {source && <div className="space-y-5">
          <div>
            <p className="font-semibold">Your image is {source.size.width} × {source.size.height} pixels, {formatBytes(source.file.size)}.</p>
            <p className="text-sm text-[#6B7280] break-all">{source.file.name}</p>
          </div>
          <div className="rounded-xl overflow-hidden bg-white p-3"><img src={source.url} alt="Original image preview" width={320} height={200} className="w-full h-40 object-contain" /></div>

          <div role="group" aria-label="Shape">
            <p className={labelClass}>Shape</p>
            <div className="flex flex-wrap gap-2">{SHAPES.map((option) => <button key={option.id} type="button" aria-pressed={shape === option.id} onClick={() => setShape(option.id)} className={chipClass(shape === option.id)}>{option.label}</button>)}</div>
          </div>

          {shape === 'custom' ? <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="resizer-width" className={labelClass}>Width (pixels)</label><input id="resizer-width" inputMode="numeric" value={width} onChange={(event) => setWidth(event.target.value.replace(/\D/g, ''))} placeholder="350" className={inputClass} /></div>
            <div><label htmlFor="resizer-height" className={labelClass}>Height (pixels)</label><input id="resizer-height" inputMode="numeric" value={height} onChange={(event) => setHeight(event.target.value.replace(/\D/g, ''))} placeholder="180" className={inputClass} /></div>
          </div> : <div>
            <label htmlFor="resizer-longest" className={labelClass}>Longest side in pixels (optional)</label>
            <input id="resizer-longest" inputMode="numeric" value={longest} onChange={(event) => setLongest(event.target.value.replace(/\D/g, ''))} placeholder="e.g. 1080" className={inputClass} />
            <p className="mt-2 text-xs text-[#6B7280]">Leave empty to keep it as large as possible. Images are never enlarged.</p>
          </div>}

          {reshaping && <div role="group" aria-label="How to fit">
            <p className={labelClass}>If the shape doesn’t match</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={fit === 'crop'} onClick={() => setFit('crop')} className={chipClass(fit === 'crop')}>Fill it (trim the edges)</button>
              <button type="button" aria-pressed={fit === 'pad'} onClick={() => setFit('pad')} className={chipClass(fit === 'pad')}>Show it all (add space)</button>
            </div>
            <p className="mt-2 text-xs text-[#6B7280]">{fit === 'crop' ? 'Good for profile photos. The middle of the image is kept.' : 'Good for logos. The space is see-through for PNG and WebP, white for JPG.'}</p>
          </div>}

          <div role="group" aria-label="Save as">
            <p className={labelClass}>Save as</p>
            <div className="flex flex-wrap gap-2">{FORMATS.map((option) => <button key={option} type="button" aria-pressed={format === option} onClick={() => setFormat(option)} className={chipClass(format === option)}>{option}</button>)}</div>
            <p className="mt-2 text-xs text-[#6B7280]">{format === 'PNG' ? 'PNG keeps every detail, so files stay bigger. Pick JPG or WebP for the smallest file.' : 'JPG and WebP make the smallest files. WebP also keeps see-through backgrounds.'}</p>
          </div>

          {format !== 'PNG' && <div>
            <label htmlFor="resizer-quality" className={labelClass}>Quality: {quality}%</label>
            <input id="resizer-quality" type="range" min={30} max={100} step={5} value={quality} onChange={(event) => setQuality(Number(event.target.value))} className="w-full accent-[#6C63FF]" />
            <p className="mt-2 text-xs text-[#6B7280]">Lower means a smaller file. Around 80% usually looks the same as the original.</p>
          </div>}

          <div>
            <label htmlFor="resizer-limit" className={labelClass}>Keep it under this many KB (optional)</label>
            <input id="resizer-limit" inputMode="numeric" value={maxKb} onChange={(event) => setMaxKb(event.target.value.replace(/\D/g, ''))} placeholder="e.g. 500" className={inputClass} />
            <p className="mt-2 text-xs text-[#6B7280]">For upload limits. We lower the quality first, then the size, until it fits. 1 MB is about 1000 KB.</p>
          </div>

          <button type="button" disabled={!!busy} onClick={() => void run()} className={buttonClass}>Resize image</button>
        </div>}
        {result && source && <div className="space-y-4 neu-inset rounded-2xl p-5">
          <p role="status" className="font-semibold text-sm">Ready: {result.size.width} × {result.size.height} pixels, {formatBytes(result.blob.size)}{saved > 0 ? ` (${saved}% smaller)` : ''}</p>
          {!result.underLimit && <p className="text-sm text-red-600">We couldn’t get it under {maxKb} KB at this size. Try JPG or WebP, or a smaller size.</p>}
          {saved <= 0 && <p className="text-sm text-[#6B7280]">This version isn’t smaller than your original. Try JPG or WebP, lower quality, or a smaller size.</p>}
          <div className="rounded-xl overflow-hidden p-3 bg-[repeating-conic-gradient(#f1f3f6_0_25%,#ffffff_0_50%)] bg-[length:16px_16px]"><img src={result.url} alt="Resized image preview" width={320} height={200} className="w-full h-48 object-contain" /></div>
          <button type="button" onClick={() => void downloadBlob(result.blob, result.filename)} className={buttonClass}>Download resized image</button>
        </div>}
        <p className="text-sm text-[#6B7280]">Everything happens on your device. We don’t upload or store your images.</p>
      </div>
    </ToolCard>
  );
}
