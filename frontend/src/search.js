// "Përgatitja" and "pergatitja" should find each other: lower case the text
// and drop the accents (ë -> e, ç -> c).
export function normalizeText(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export const matchesSearch = (title, search) => normalizeText(title).includes(normalizeText(search.trim()));
