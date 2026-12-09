import { useState } from 'react';
import { ToolCard } from '../ToolCard';
import { buildSmartLinks } from './smartLinks';
import type { SmartResult } from './smartLinks';

const buttonClass = 'neu-extruded-sm rounded-2xl px-5 py-2.5 text-sm font-semibold text-[#6C63FF] hover:-translate-y-0.5 active:translate-y-0.5 transition-transform whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#6C63FF]';

export function SmartLinks() {
  const [link, setLink] = useState('');
  const [result, setResult] = useState<SmartResult | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  function generate(event: React.FormEvent) {
    event.preventDefault();
    setCopied('');
    try { setResult(buildSmartLinks(link)); setError(''); }
    catch (cause) { setResult(null); setError(cause instanceof Error ? cause.message : 'Could not read that link.'); }
  }

  async function copy(url: string) {
    try { await navigator.clipboard.writeText(url); setCopied(url); setTimeout(() => setCopied(''), 1500); }
    catch { /* the link is selectable, so it can still be copied by hand */ }
  }

  return (
    <ToolCard title="Smart Link Shortcuts" subtitle={
      <ul className="list-disc pl-5 space-y-1">
        <li><strong>YouTube channel</strong> → a link that pops up the Subscribe button.</li>
        <li><strong>Google Doc, Sheet, or Slides</strong> → “make a copy”, instant PDF, or a clean preview.</li>
        <li><strong>Google Drive or Dropbox file</strong> → a link that downloads right away.</li>
      </ul>
    }>
      <form onSubmit={generate} className="space-y-4">
        <div>
          <label htmlFor="smart-link" className="block text-sm font-semibold mb-2">Paste your link</label>
          <input id="smart-link" type="text" inputMode="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://www.youtube.com/@yourchannel"
            className="neu-inset-sm rounded-2xl px-4 py-3 w-full min-w-0 bg-transparent text-base placeholder:text-[#9AA3B2] focus-visible:ring-2 focus-visible:ring-[#6C63FF]" />
        </div>
        <button type="submit" className={`${buttonClass} w-full py-4 text-base`}>Make smart links</button>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </form>
      {result && <div className="mt-8 space-y-4">
        <p role="status" className="font-semibold">That’s a {result.service}. Here {result.links.length === 1 ? 'is your link' : 'are your links'}:</p>
        <ul className="space-y-4">
          {result.links.map((item) => <li key={item.url} className="neu-inset rounded-2xl p-4 sm:p-5 space-y-3">
            <div>
              <p className="font-semibold text-sm">{item.label}</p>
              <p className="text-sm text-[#6B7280]">{item.description}</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <code className="font-mono text-sm break-all flex-1 select-all min-w-0">{item.url}</code>
              <button type="button" onClick={() => void copy(item.url)} aria-label={`Copy ${item.label} link`} className={buttonClass}>{copied === item.url ? 'Copied!' : 'Copy'}</button>
            </div>
          </li>)}
        </ul>
        {result.service !== 'YouTube channel' && <p className="text-xs text-[#6B7280]">Make sure sharing is set to “Anyone with the link”, or people will be asked to sign in.</p>}
      </div>}
    </ToolCard>
  );
}
