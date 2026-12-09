export type SmartLink = { label: string; description: string; url: string };
export type SmartResult = { service: string; links: SmartLink[] };

const GOOGLE_FILES: Record<string, { name: string; format: string; formatLabel: string }> = {
  document: { name: 'Google Doc', format: 'docx', formatLabel: 'Word file' },
  spreadsheets: { name: 'Google Sheet', format: 'xlsx', formatLabel: 'Excel file' },
  presentation: { name: 'Google Slides', format: 'pptx', formatLabel: 'PowerPoint file' },
};

/** Turns a pasted share link into ready-made shortcut links. Throws an Error with a message for the visitor. */
export function buildSmartLinks(raw: string): SmartResult {
  const text = raw.trim();
  if (!text) throw new Error('Paste a link to get started.');
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); }
  catch { throw new Error('That doesn’t look like a link. Paste the full address from your browser.'); }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');

  if (host === 'youtube.com' || host === 'youtu.be') {
    const channel = host === 'youtube.com' ? /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)/.exec(url.pathname)?.[1] : undefined;
    if (!channel) throw new Error('Paste your channel link (like youtube.com/@yourname), not a video link.');
    return { service: 'YouTube channel', links: [{
      label: 'One-tap subscribe',
      description: 'Opens your channel with a “Confirm channel subscription” pop-up already showing.',
      url: `https://www.youtube.com/${channel}?sub_confirmation=1`,
    }] };
  }

  if (host === 'docs.google.com') {
    const match = /^\/(document|spreadsheets|presentation)\/d\/([\w-]{20,})/.exec(url.pathname);
    const kind = match?.[1] ? GOOGLE_FILES[match[1]] : undefined;
    if (!match || !kind) throw new Error('Paste the link from your Google Doc, Sheet, or Slides address bar or Share button.');
    const base = `https://docs.google.com/${match[1]}/d/${match[2]}`;
    return { service: kind.name, links: [
      { label: 'Make a copy', description: 'Asks people to make their own copy — perfect for templates and worksheets.', url: `${base}/copy` },
      { label: 'Download as PDF', description: 'Downloads a PDF straight away, without opening the editor.', url: `${base}/export?format=pdf` },
      { label: `Download as ${kind.formatLabel}`, description: `Downloads it as a ${kind.formatLabel} straight away.`, url: `${base}/export?format=${kind.format}` },
      { label: 'Clean preview', description: 'Shows it without menus or toolbars, just for reading.', url: `${base}/preview` },
    ] };
  }

  if (host === 'drive.google.com') {
    const id = /^\/file\/d\/([\w-]{20,})/.exec(url.pathname)?.[1] ?? url.searchParams.get('id');
    if (!id || !/^[\w-]{20,}$/.test(id)) throw new Error('Paste the share link of a single Google Drive file (not a folder).');
    return { service: 'Google Drive file', links: [
      { label: 'Instant download', description: 'Starts the download instead of opening the Drive preview page.', url: `https://drive.google.com/uc?export=download&id=${id}` },
      { label: 'Clean preview', description: 'Shows the file without the Drive menus.', url: `https://drive.google.com/file/d/${id}/preview` },
    ] };
  }

  if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) {
    const variant = (key: 'dl' | 'raw') => {
      const next = new URL(url.href);
      next.searchParams.delete('dl');
      next.searchParams.delete('raw');
      next.searchParams.set(key, '1');
      return next.href;
    };
    return { service: 'Dropbox link', links: [
      { label: 'Instant download', description: 'Starts the download instead of opening the Dropbox preview page.', url: variant('dl') },
      { label: 'Show it directly', description: 'Opens the file itself in the browser — handy for images, audio, and PDFs.', url: variant('raw') },
    ] };
  }

  throw new Error('No shortcut for that link yet. Try a YouTube channel, a Google Doc, Sheet or Slides, a Google Drive file, or a Dropbox link.');
}
