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

export function parseGoodreadsBook(html, editionId) {
  const scripts = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
  let structured = null;
  let state = null;
  for (const script of scripts) {
    try {
      if (/\bid\s*=\s*['"]__NEXT_DATA__['"]/i.test(script[1])) state = JSON.parse(script[2])?.props?.pageProps?.apolloState;
      else if (/\btype\s*=\s*['"]application\/ld\+json['"]/i.test(script[1])) structured ||= firstBook(JSON.parse(script[2]));
    } catch { /* Other JSON-LD blocks may be incomplete or unrelated. */ }
  }
  const entries = state && typeof state === 'object' ? Object.entries(state).filter(([key, value]) => key.startsWith('Book:') && value && typeof value === 'object') : [];
  const exact = editionId ? entries.find(([, book]) => String(book.legacyId || '') === String(editionId)) : undefined;
  const embedded = exact?.[1] || (!editionId && entries.length === 1 ? entries[0][1] : null);
  const title = typeof structured?.name === 'string' ? structured.name.trim() : typeof embedded?.titleComplete === 'string' ? embedded.titleComplete.trim() : typeof embedded?.title === 'string' ? embedded.title.trim() : '';
  if (!title) return null;
  const authors = Array.isArray(structured?.author) ? structured.author : [structured?.author];
  let author = authors.map(item => typeof item === 'string' ? item : item?.name).filter(item => typeof item === 'string').join(', ');
  const contributor = embedded?.primaryContributorEdge?.node;
  const authorNode = contributor?.__ref ? state?.[contributor.__ref] : contributor;
  if (!author && typeof authorNode?.name === 'string') author = authorNode.name;
  const rawImage = Array.isArray(structured?.image) ? structured.image[0] : structured?.image;
  const image = (typeof rawImage === 'string' ? rawImage : rawImage?.url) || embedded?.imageUrl;
  const cover = typeof image === 'string' && /^https:\/\//i.test(image) ? image : '';
  const details = embedded?.details || {};
  const publisher = details.publisher || (typeof structured?.publisher === 'string' ? structured.publisher : structured?.publisher?.name);
  const timestamp = typeof details.publicationTime === 'number' ? new Date(details.publicationTime) : null;
  const year = timestamp && !Number.isNaN(timestamp.getTime()) ? String(timestamp.getUTCFullYear()) : typeof structured?.datePublished === 'string' ? structured.datePublished.match(/\b(?:1[5-9]|20)\d{2}\b/)?.[0] || '' : '';
  const stripped = embedded?.['description({"stripped":true})'];
  const description = typeof stripped === 'string' ? stripped : typeof embedded?.description === 'string' ? embedded.description : typeof structured?.description === 'string' ? structured.description : '';
  const language = details.language?.name || (typeof structured?.inLanguage === 'string' ? structured.inLanguage : '');
  return { title, author, cover, description, published: year, editionPublisher: typeof publisher === 'string' ? publisher : '', editionIsbn: typeof (details.isbn13 || details.isbn || structured?.isbn) === 'string' ? (details.isbn13 || details.isbn || structured.isbn) : '', editionLanguage: typeof language === 'string' ? language : '' };
}
