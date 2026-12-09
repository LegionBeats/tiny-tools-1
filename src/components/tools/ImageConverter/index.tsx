import { useEffect, useRef, useState } from 'react';
import { useHydrated } from '@tanstack/react-router';
import { ToolCard } from '../ToolCard';
import { convertWebp, pngFilename, validateWebp } from './conversion';

export function ImageConverter() {
  const hydrated = useHydrated();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<{ blob: Blob; filename: string; url: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const version = useRef(0);

  useEffect(() => () => { version.current += 1; }, []);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  function selectFile(next: File | undefined) {
    version.current += 1;
    setBusy(false);
    setResult(null);
    setError(next ? validateWebp(next) ?? '' : '');
    setFile(next && !validateWebp(next) ? next : null);
  }

  async function convert() {
    if (!file) { setError('Please choose a WebP image first.'); return; }
    const current = ++version.current;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const blob = await convertWebp(file);
      if (current === version.current) {
        setResult({ blob, filename: pngFilename(file.name), url: URL.createObjectURL(blob) });
      }
    } catch (cause) {
      if (current === version.current) setError(cause instanceof Error && cause.message !== 'The source image cannot be decoded.' ? cause.message : 'We couldn’t read this WebP image. Please try another file.');
    } finally {
      if (current === version.current) setBusy(false);
    }
  }

  async function download() {
    if (!result) return;
    const output = new File([result.blob], result.filename, { type: 'image/png' });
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

  const buttonClass = 'w-full neu-extruded-sm rounded-2xl px-6 py-3 text-base font-semibold text-[#6C63FF] hover:-translate-y-0.5 active:translate-y-0.5 transition-transform focus-visible:ring-2 focus-visible:ring-[#6C63FF] disabled:opacity-50 disabled:transform-none';
  return (
    <ToolCard title="WebP to PNG" subtitle="Turn a WebP image into a PNG you can use anywhere. Your image stays on your device.">
      <div className="space-y-5">
        <div>
          <label htmlFor="converter-file" className="block text-sm font-semibold mb-2">Choose a WebP image</label>
          <input id="converter-file" type="file" accept="image/webp,.webp" disabled={!hydrated} onChange={(event) => selectFile(event.target.files?.[0])} aria-describedby="converter-help" className="neu-inset-sm rounded-2xl p-4 w-full min-w-0 text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-transparent file:font-semibold file:text-[#6C63FF] file:cursor-pointer focus-visible:ring-2 focus-visible:ring-[#6C63FF]" />
          <p id="converter-help" className="mt-2 text-sm text-[#6B7280]">Up to 20 MB and 24 megapixels. Animated images become a single still image. Metadata isn’t preserved.</p>
        </div>
        <button type="button" disabled={!hydrated || busy} onClick={convert} className={buttonClass}>{busy ? 'Converting…' : 'Convert to PNG'}</button>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {result && <div className="space-y-4 neu-inset rounded-2xl p-5">
          <p role="status" className="font-semibold text-sm break-all">Your PNG is ready: {result.filename}</p>
          <div className="rounded-xl overflow-hidden bg-white p-3">
            <img src={result.url} alt="Converted PNG preview" width={320} height={240} className="w-full h-60 object-contain" />
          </div>
          <p className="text-sm text-[#6B7280]">Transparency and original dimensions are kept.</p>
          <button type="button" onClick={download} className={buttonClass}>Download PNG</button>
        </div>}
      </div>
    </ToolCard>
  );
}
