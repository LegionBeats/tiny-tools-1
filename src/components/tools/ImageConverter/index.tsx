import { useEffect, useRef, useState } from 'react';
import { useHydrated } from '@tanstack/react-router';
import { ToolCard } from '../ToolCard';
import { convertImage, fetchImage, inspectImage, otherFormats, outputFilename } from './conversion';
import type { ImageFormat } from './conversion';

type Source = { file: File; format: ImageFormat; url: string };
type Result = { blob: Blob; filename: string; format: ImageFormat; url: string };

export function ImageConverter() {
  const hydrated = useHydrated();
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [dragging, setDragging] = useState(false);
  const version = useRef(0);
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => { version.current += 1; request.current?.abort(); }, []);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  function reset() {
    request.current?.abort();
    version.current += 1;
    setSource(null);
    setResult(null);
    setError('');
    return version.current;
  }

  async function acceptFile(file: File, current: number) {
    const format = await inspectImage(file);
    if (current === version.current) setSource({ file, format, url: URL.createObjectURL(file) });
  }

  async function selectFile(file: File | undefined) {
    if (!file) return;
    const current = reset();
    setBusy('Checking image…');
    try { await acceptFile(file, current); }
    catch (cause) { if (current === version.current) setError(cause instanceof Error ? cause.message : 'Could not read this image.'); }
    finally { if (current === version.current) setBusy(''); }
  }

  async function loadLink(event: React.FormEvent) {
    event.preventDefault();
    const current = reset();
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20_000);
    setBusy('Loading image…');
    try { await acceptFile(await fetchImage(link, controller.signal), current); }
    catch (cause) {
      if (current === version.current) setError(controller.signal.aborted ? 'The image took too long to load. Try another link or choose a file.' : cause instanceof Error ? cause.message : 'Could not load this image.');
    } finally {
      clearTimeout(timeout);
      if (current === version.current) setBusy('');
    }
  }

  async function convert(format: ImageFormat) {
    if (!source) return;
    const current = ++version.current;
    setBusy(`Converting to ${format}…`);
    setError('');
    setResult(null);
    try {
      const blob = await convertImage(source.file, format);
      if (current === version.current) setResult({ blob, filename: outputFilename(source.file.name, format), format, url: URL.createObjectURL(blob) });
    } catch (cause) { if (current === version.current) setError(cause instanceof Error ? cause.message : 'Could not convert this image.'); }
    finally { if (current === version.current) setBusy(''); }
  }

  async function download() {
    if (!result) return;
    const output = new File([result.blob], result.filename, { type: result.blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [output] })) {
      try { await navigator.share({ files: [output], title: result.filename }); return; }
      catch (cause) { if (cause instanceof DOMException && cause.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(result.blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = result.filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  const buttonClass = 'w-full neu-extruded-sm rounded-2xl px-4 py-3 text-base font-semibold text-[#6C63FF] hover:-translate-y-0.5 active:translate-y-0.5 transition-transform focus-visible:ring-2 focus-visible:ring-[#6C63FF] disabled:opacity-50 disabled:transform-none';
  const previewClass = 'rounded-xl overflow-hidden bg-white p-3';
  return (
    <ToolCard title="Image Converter" subtitle="Switch between JPG, PNG, and WebP. Drop a file, browse your device, or paste an image link.">
      <div className="space-y-5">
        <div data-testid="image-dropzone" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={(event) => {
          event.preventDefault(); setDragging(false);
          if (event.dataTransfer.files.length > 1) { reset(); setBusy(''); setError('Please drop one image at a time.'); return; }
          void selectFile(event.dataTransfer.files[0]);
        }} className={`neu-inset-sm rounded-2xl p-5 text-center space-y-3 ${dragging ? 'ring-2 ring-[#6C63FF]' : ''}`}>
          <p className="font-semibold">{dragging ? 'Drop your image here' : 'Drag and drop your image here'}</p>
          <button type="button" disabled={!hydrated} onClick={() => input.current?.click()} className={buttonClass}>Choose image</button>
          <input ref={input} aria-label="Image file" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={!hydrated} onChange={(event) => { void selectFile(event.target.files?.[0]); event.target.value = ''; }} className="sr-only" tabIndex={-1} />
          <p id="converter-help" className="text-sm text-[#6B7280]">JPG, PNG, or WebP · Up to 20 MB and 24 megapixels</p>
        </div>
        <form onSubmit={loadLink} className="space-y-3">
          <label htmlFor="converter-link" className="block text-sm font-semibold">Or paste an image link</label>
          <input id="converter-link" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://example.com/image.png" type="text" inputMode="url" aria-describedby="converter-link-help" className="neu-inset-sm rounded-2xl px-4 py-3 w-full min-w-0 bg-transparent focus-visible:ring-2 focus-visible:ring-[#6C63FF]" />
          <p id="converter-link-help" className="text-sm text-[#6B7280]">Use a link directly to an image, not a webpage. Some websites block image links; choose a downloaded file instead.</p>
          <button type="submit" disabled={!hydrated || !link.trim() || !!busy} className={buttonClass}>Load image</button>
        </form>
        {busy && <p role="status" className="text-sm">{busy}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {source && <div className="space-y-4">
          <p className="font-semibold">Your image is a {source.format}.</p>
          <p className="text-sm text-[#6B7280] break-all">{source.file.name}</p>
          <div className={previewClass}><img src={source.url} alt="Original image preview" width={320} height={200} loading="lazy" className="w-full h-48 object-contain" /></div>
          <p className="text-sm text-[#6B7280]">PNG and WebP keep transparency. JPG turns transparent areas white. Original dimensions are kept; animated images become a still image and metadata isn’t preserved.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{otherFormats(source.format).map((format) => <button key={format} type="button" disabled={!!busy} onClick={() => void convert(format)} className={buttonClass}>Convert to {format}</button>)}</div>
        </div>}
        {result && <div className="space-y-4 neu-inset rounded-2xl p-5">
          <p role="status" className="font-semibold text-sm break-all">Your {result.format} is ready: {result.filename}</p>
          <div className={previewClass}><img src={result.url} alt="Converted image preview" width={320} height={200} loading="lazy" className="w-full h-48 object-contain" /></div>
          <button type="button" onClick={download} className={buttonClass}>Download {result.format}</button>
        </div>}
        <p className="text-sm text-[#6B7280]">Conversion happens on your device. We don’t upload or store your images.</p>
      </div>
    </ToolCard>
  );
}
