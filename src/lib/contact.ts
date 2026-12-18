/** Contact links built from `settings`, as plain URLs that work in in-app browsers (spec §8.1). */

/** "096 170 44 35" or "+84 961 704 435" -> "+84961704435". */
export function telHref(phone: string): string {
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('84')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  return `tel:+84${d}`;
}

/** Zalo chat link for a phone number or OA id (digits). */
export function zaloHref(zalo: string): string {
  return `https://zalo.me/${zalo.replace(/\D/g, '')}`;
}

/** "0961704435" -> "0961 704 435" for display. */
export function formatPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : phone;
}
