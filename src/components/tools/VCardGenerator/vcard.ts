export type Contact = {
  firstName: string; lastName: string; phone: string; email: string;
  company: string; title: string; website: string;
};

const escapeValue = (value: string) => value.trim().replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function normalizeWebsite(raw: string): string {
  const value = raw.trim();
  return !value || /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
}

/** A vCard 3.0 contact file, the version phone cameras and address books read most reliably. */
export function buildVCard(contact: Contact): string {
  const first = escapeValue(contact.firstName);
  const last = escapeValue(contact.lastName);
  const company = escapeValue(contact.company);
  const fullName = [first, last].filter(Boolean).join(' ') || company;
  if (!fullName) throw new Error('Add a name or a company so the contact has something to be saved as.');
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${last};${first};;;`, `FN:${fullName}`];
  if (company) lines.push(`ORG:${company}`);
  if (contact.title.trim()) lines.push(`TITLE:${escapeValue(contact.title)}`);
  if (contact.phone.trim()) lines.push(`TEL;TYPE=CELL:${contact.phone.trim().replace(/[^\d+]/g, '')}`);
  if (contact.email.trim()) lines.push(`EMAIL;TYPE=INTERNET:${escapeValue(contact.email)}`);
  if (contact.website.trim()) lines.push(`URL:${normalizeWebsite(contact.website)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function vcardFilename(contact: Contact): string {
  const slug = `${contact.firstName} ${contact.lastName}`.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    || contact.company.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'contact'}.vcf`;
}
