/** The kinds of field a content file holds, shared by every schema in src/content. */
import { z } from 'astro/zod';

/** A text that must be written. */
export const text = z.string().trim().min(1, 'Không để trống');
/** A text that may be left empty: the CMS leaves the field out of the file, and the site shows nothing. */
export const maybe = z.string().trim().default('');
/** A list of short texts; lines left empty in the form are dropped. */
export const lines = z.array(z.string().trim()).default([]).transform((x) => x.filter(Boolean));
/** Digits typed in a text field ("120"); a file edited by hand may hold a bare number. */
export const digits = (pattern: RegExp, message: string) =>
  z.preprocess((v) => (typeof v === 'number' ? String(v) : (v ?? '')), z.string().trim().regex(pattern, message));

/**
 * A link written into an href: https only (final review SEC-1, D-030). z.string().url() alone also
 * accepted javascript: and data: URLs, which would run script on linglot.vn from a content-only edit.
 */
export const httpsUrl = z
  .url({ protocol: /^https$/, error: 'Link phải bắt đầu bằng https://' })
  .refine((u) => /^https:\/\/[^/\s]/i.test(u), { message: 'Link phải bắt đầu bằng https://' });

/** The paragraphs of a longer text: one per line. */
export const paragraphs = (s: string): string[] => s.split(/\n+/).map((x) => x.trim()).filter(Boolean);

/**
 * A date as a person types it, "12/2026", "21/11/2026" or "2026" (or as files had it before,
 * "2026-12"), as the "2026-12" the pages sort and group by. Undefined when there is no such date.
 */
export function isoDate(typed: string): string | undefined {
  const s = typed.trim();
  const [y, m, d] = /^\d{4}\b/.test(s) ? s.split('-') : s.split(/\s*[/.-]\s*/).reverse();
  if (![y, m ?? '1', d ?? '1'].every((x) => /^\d{1,4}$/.test(x)) || !/^20\d{2}$/.test(y)) return undefined;
  const real = new Date(Date.UTC(Number(y), Number(m ?? 1) - 1, Number(d ?? 1)));
  if (real.getUTCMonth() !== Number(m ?? 1) - 1 || real.getUTCDate() !== Number(d ?? 1)) return undefined;
  return [y, m?.padStart(2, '0'), d?.padStart(2, '0')].filter(Boolean).join('-');
}
