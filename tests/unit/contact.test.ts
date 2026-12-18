import { describe, expect, it } from 'vitest';
import { formatPhone, telHref, zaloHref } from '../../src/lib/contact';

describe('contact links', () => {
  it('builds international tel: links from local formats', () => {
    expect(telHref('096 170 44 35')).toBe('tel:+84961704435');
    expect(telHref('0869 026 403')).toBe('tel:+84869026403');
    expect(telHref('+84 961 704 435')).toBe('tel:+84961704435');
  });
  it('builds a plain zalo.me link, never a zalo:// scheme', () => {
    expect(zaloHref('0961704435')).toBe('https://zalo.me/0961704435');
  });
  it('groups a 10-digit number as 4-3-3', () => {
    expect(formatPhone('096 170 44 35')).toBe('0961 704 435');
    expect(formatPhone('12345')).toBe('12345');
  });
});

describe('isPostUrl', () => {
  it('tells a single post from the page itself', async () => {
    const { isPostUrl } = await import('../../src/lib/contact');
    expect(isPostUrl('https://www.facebook.com/linglotacademy')).toBe(false);
    expect(isPostUrl('https://www.facebook.com/linglotacademy/')).toBe(false);
    expect(isPostUrl('https://www.facebook.com/linglotacademy/posts/pfbid02abc')).toBe(true);
    expect(isPostUrl('https://www.facebook.com/permalink.php?story_fbid=1&id=2')).toBe(true);
    expect(isPostUrl('https://www.facebook.com/photo?fbid=123')).toBe(true);
    expect(isPostUrl('https://www.facebook.com/share/p/1ABC/')).toBe(true);
    expect(isPostUrl('not a url')).toBe(false);
  });
});
