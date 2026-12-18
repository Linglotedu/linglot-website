/**
 * Normalises a Vietnamese mobile number as parents type it ("0961 704 435", "0961.704.435",
 * "+84 961 704 435", "84961704435", "(+84)961704435", "+84 0961 704 435") to "0961704435".
 * Returns null for anything that is not a 10-digit mobile number (03, 05, 07, 08, 09).
 */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/[\s.\-()]/g, '');
  if (/^\+?84/.test(d)) d = '0' + d.replace(/^\+?840?/, '');
  // A mobile number typed without its leading 0 ("961 704 435").
  else if (/^[35789]\d{8}$/.test(d)) d = '0' + d;
  return /^0[35789]\d{8}$/.test(d) ? d : null;
}

/** "0961704435" -> "0961 704 435" for messages to staff. */
export function displayPhone(phone: string): string {
  return /^\d{10}$/.test(phone) ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone;
}
