/**
 * The form's inline phone check as JavaScript source, so LeadForm can inline it (no bundle) and a
 * unit test can prove it accepts exactly what worker/phone.ts `normalizePhone` accepts. The Worker
 * stays the real check; this only lets a parent with JavaScript fix a typo before the round trip.
 */
export const PHONE_OK_JS =
  "function(v){var s=v.replace(/[\\s.\\-()]/g,''),p=s.charAt(0)=='+',d=p?s.slice(1):s;if(!/^\\d+$/.test(d))return false;" +
  "if(/^84/.test(d)&&(p||/^840?\\d{9}$/.test(d)))d='0'+d.slice(2).replace(/^0/,'');else if(p)return false;" +
  "else if(/^[35789]\\d{8}$/.test(d))d='0'+d;return/^0[35789]\\d{8}$/.test(d)}";
