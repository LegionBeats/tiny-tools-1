import { describe, expect, it } from 'vitest';
import { buildVCard, vcardFilename } from './vcard';
import type { Contact } from './vcard';

const empty: Contact = { firstName: '', lastName: '', phone: '', email: '', company: '', title: '', website: '' };

describe('buildVCard', () => {
  it('writes every filled-in field', () => {
    const card = buildVCard({ firstName: 'Jane', lastName: 'Rivera', phone: '(415) 555-0100', email: 'jane@example.com', company: 'Acme, Inc.', title: 'Founder', website: 'example.com' });
    expect(card.split('\r\n')).toEqual([
      'BEGIN:VCARD', 'VERSION:3.0', 'N:Rivera;Jane;;;', 'FN:Jane Rivera', 'ORG:Acme\\, Inc.', 'TITLE:Founder',
      'TEL;TYPE=CELL:4155550100', 'EMAIL;TYPE=INTERNET:jane@example.com', 'URL:https://example.com', 'END:VCARD',
    ]);
  });
  it('leaves out blank fields and falls back to the company name', () => {
    expect(buildVCard({ ...empty, company: 'Acme' }).split('\r\n')).toEqual(['BEGIN:VCARD', 'VERSION:3.0', 'N:;;;;', 'FN:Acme', 'ORG:Acme', 'END:VCARD']);
  });
  it('needs a name or a company', () => {
    expect(() => buildVCard({ ...empty, phone: '555' })).toThrow();
  });
  it('names the file after the person', () => {
    expect(vcardFilename({ ...empty, firstName: 'Jane', lastName: "O'Neil" })).toBe('jane-o-neil.vcf');
    expect(vcardFilename(empty)).toBe('contact.vcf');
  });
});
