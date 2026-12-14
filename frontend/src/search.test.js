import { matchesSearch, normalizeText } from './search.js';

describe('search', () => {
  it('ignores case and accents', () => {
    expect(normalizeText('Përgatitja E Çështjes')).toBe('pergatitja e ceshtjes');
  });

  it('finds Albanian titles typed without the special letters', () => {
    expect(matchesSearch('Përgatitja e demonstrimit', 'pergatitja')).toBe(true);
    expect(matchesSearch('Çështje ligjore', 'ceshtje')).toBe(true);
    expect(matchesSearch('Takim me partnerët', 'PARTNERET')).toBe(true);
  });

  it('finds titles when the search has the special letters', () => {
    expect(matchesSearch('Pergatitja e demonstrimit', 'përgatitja')).toBe(true);
  });

  it('does not match unrelated titles and trims the search', () => {
    expect(matchesSearch('Buxheti i marketingut', 'sprint')).toBe(false);
    expect(matchesSearch('Buxheti i marketingut', '  buxheti ')).toBe(true);
  });

  it('matches everything for an empty search', () => {
    expect(matchesSearch('Çdo titull', '')).toBe(true);
    expect(matchesSearch('Çdo titull', '   ')).toBe(true);
  });
});
