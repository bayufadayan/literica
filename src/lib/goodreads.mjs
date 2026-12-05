export function goodreadsEditionUrl(input) {
  let url;
  try { url = new URL(input.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || !['goodreads.com', 'www.goodreads.com'].includes(url.hostname) || url.port || url.username || url.password) return null;
  if (!/^\/book\/show\/\d+(?:-[^/]*)?\/?$/.test(url.pathname)) return null;
  return `https://www.goodreads.com${url.pathname}`;
}

function firstBook(value) {
  if (Array.isArray(value)) return value.map(firstBook).find(Boolean);
  if (!value || typeof value !== 'object') return null;
  const type = value['@type'];
  if (type === 'Book' || (Array.isArray(type) && type.includes('Book'))) return value;
  return firstBook(value['@graph']);
}

export function parseGoodreadsBook(html) {
  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
  for (const script of scripts) {
    if (!/\btype\s*=\s*['"]application\/ld\+json['"]/i.test(script[1])) continue;
    try {
      const book = firstBook(JSON.parse(script[2]));
      if (!book || typeof book.name !== 'string' || !book.name.trim()) continue;
      const authors = Array.isArray(book.author) ? book.author : [book.author];
      const author = authors.map(item => typeof item === 'string' ? item : item?.name).filter(item => typeof item === 'string').join(', ');
      const rawImage = Array.isArray(book.image) ? book.image[0] : book.image;
      const image = typeof rawImage === 'string' ? rawImage : rawImage?.url;
      const cover = typeof image === 'string' && /^https:\/\//i.test(image) ? image : '';
      const publisher = typeof book.publisher === 'string' ? book.publisher : book.publisher?.name;
      return { title: book.name.trim(), author, cover, published: typeof book.datePublished === 'string' ? book.datePublished.match(/\b(?:1[5-9]|20)\d{2}\b/)?.[0] || '' : '', editionPublisher: typeof publisher === 'string' ? publisher : '', editionIsbn: typeof book.isbn === 'string' ? book.isbn : '', editionLanguage: typeof book.inLanguage === 'string' ? book.inLanguage : '' };
    } catch { /* Other JSON-LD blocks may be incomplete or unrelated. */ }
  }
  return null;
}
