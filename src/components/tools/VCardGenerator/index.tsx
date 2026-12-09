import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { ToolCard } from '../ToolCard';
import { downloadBlob } from '../download';
import { buildVCard, vcardFilename } from './vcard';
import type { Contact } from './vcard';

const EMPTY: Contact = { firstName: '', lastName: '', phone: '', email: '', company: '', title: '', website: '' };
const FIELDS: { key: keyof Contact; label: string; placeholder: string; type: string; autoComplete: string; half?: boolean }[] = [
  { key: 'firstName', label: 'First name', placeholder: 'Jane', type: 'text', autoComplete: 'given-name', half: true },
  { key: 'lastName', label: 'Last name', placeholder: 'Rivera', type: 'text', autoComplete: 'family-name', half: true },
  { key: 'phone', label: 'Phone', placeholder: '+1 555 123 4567', type: 'tel', autoComplete: 'tel' },
  { key: 'email', label: 'Email', placeholder: 'jane@example.com', type: 'email', autoComplete: 'email' },
  { key: 'company', label: 'Company or artist name', placeholder: 'Acme Studios', type: 'text', autoComplete: 'organization', half: true },
  { key: 'title', label: 'Job title', placeholder: 'Producer', type: 'text', autoComplete: 'organization-title', half: true },
  { key: 'website', label: 'Website', placeholder: 'yoursite.com', type: 'text', autoComplete: 'url' },
];
const buttonClass = 'neu-extruded-sm rounded-2xl px-6 py-3 text-sm font-semibold text-[#6C63FF] hover:-translate-y-0.5 active:translate-y-0.5 transition-transform focus-visible:ring-2 focus-visible:ring-[#6C63FF]';

export function VCardGenerator() {
  const [contact, setContact] = useState<Contact>(EMPTY);
  const [card, setCard] = useState<{ text: string; filename: string } | null>(null);
  const [error, setError] = useState('');
  const qr = useRef<HTMLDivElement>(null);

  function generate(event: React.FormEvent) {
    event.preventDefault();
    try { setCard({ text: buildVCard(contact), filename: vcardFilename(contact) }); setError(''); }
    catch (cause) { setCard(null); setError(cause instanceof Error ? cause.message : 'Could not make this contact card.'); }
  }

  function downloadQr() {
    qr.current?.querySelector('canvas')?.toBlob((blob) => {
      if (blob && card) void downloadBlob(blob, card.filename.replace(/\.vcf$/, '-qr.png'));
    }, 'image/png');
  }

  return (
    <ToolCard title="Contact Card Maker" subtitle="Fill in your details and get a QR code people can scan to save you straight into their phone contacts — plus a contact file you can send or attach.">
      <form onSubmit={generate} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FIELDS.map((field) => <div key={field.key} className={field.half ? '' : 'sm:col-span-2'}>
            <label htmlFor={`vcard-${field.key}`} className="block text-sm font-semibold mb-2">{field.label}</label>
            <input id={`vcard-${field.key}`} type={field.type} autoComplete={field.autoComplete} placeholder={field.placeholder} maxLength={120} value={contact[field.key]}
              onChange={(event) => setContact((previous) => ({ ...previous, [field.key]: event.target.value }))}
              className="neu-inset-sm rounded-2xl px-4 py-3 w-full min-w-0 bg-transparent text-base placeholder:text-[#9AA3B2] focus-visible:ring-2 focus-visible:ring-[#6C63FF]" />
          </div>)}
        </div>
        <p className="text-xs text-[#6B7280]">Only fill in what you want to share. Empty fields are left out.</p>
        <button type="submit" className={`${buttonClass} w-full py-4 text-base`}>Make my contact card</button>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </form>
      {card && <div className="mt-8 flex flex-col items-center text-center gap-5">
        <div ref={qr} className="neu-extruded rounded-3xl p-6 sm:p-8 inline-block">
          <QRCodeCanvas value={card.text} size={240} bgColor="#E0E5EC" fgColor="#3D4852" level="M" marginSize={2} title="Contact card QR code" />
        </div>
        <p className="text-sm text-[#6B7280] max-w-sm">Point a phone camera at this code and it offers to add the contact. Put it on business cards, flyers, or your merch table.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={downloadQr} className={buttonClass}>Download QR Code</button>
          <button type="button" onClick={() => void downloadBlob(new Blob([card.text], { type: 'text/vcard' }), card.filename)} className={buttonClass}>Download contact file</button>
        </div>
        <p className="text-xs text-[#6B7280]">Your details stay on your device. Nothing is saved or sent anywhere.</p>
      </div>}
    </ToolCard>
  );
}
