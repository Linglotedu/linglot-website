/**
 * The "Lưu số Linglot" contact card (/linglot.vcf), built from the settings at build time: the
 * centre's name, its Zalo number first, the other phone numbers and the website. Nothing personal.
 * A parent who saves it sees Linglot's first Zalo message in their normal chats, not in "strangers".
 */
import { formatPhone, telHref } from './contact';

interface ContactSettings {
  zalo: string;
  phones: string[];
}

const e164 = (phone: string) => telHref(phone).slice('tel:'.length);

export function buildVcard(s: ContactSettings, site = 'https://linglot.vn/'): string {
  const numbers = [s.zalo, ...s.phones].map(e164).filter((n, i, all) => all.indexOf(n) === i);
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:Linglot Academy',
    'N:;Linglot Academy;;;',
    'ORG:Linglot Academy',
    ...numbers.map((n) => `TEL;TYPE=CELL${n === e164(s.zalo) ? ',PREF' : ''}:${n}`),
    `URL:${site}`,
    `NOTE:Zalo ${formatPhone(s.zalo)}`,
    'END:VCARD',
  ];
  return lines.join('\r\n') + '\r\n';
}
