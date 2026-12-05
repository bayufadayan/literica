import { NextResponse } from 'next/server';

type Volume = { id: string; volumeInfo?: { title?: string; authors?: string[]; publisher?: string; publishedDate?: string; description?: string; language?: string; infoLink?: string; imageLinks?: { thumbnail?: string; smallThumbnail?: string }; industryIdentifiers?: { type: string; identifier: string }[] } };

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (!key) return NextResponse.json({ error: 'Google Books belum diatur. Tambahkan GOOGLE_BOOKS_API_KEY di .env.local, lalu jalankan ulang aplikasi.' }, { status: 503 });
  const query = (params.get('q') || '').trim();
  const publisher = (params.get('publisher') || '').trim();
  const isbn = (params.get('isbn') || '').replace(/[-\s]/g, '').toUpperCase();
  const language = params.get('language') || 'ind';
  if (!['ind', 'eng', 'all'].includes(language) || query.length > 200 || publisher.length > 120 || !/^[0-9X]{0,13}$/.test(isbn)) return NextResponse.json({ error: 'Filter pencarian tidak valid. Periksa ISBN.' }, { status: 400 });
  if (!query && !publisher && !isbn) return NextResponse.json({ books: [] });
  try {
    const url = new URL('https://www.googleapis.com/books/v1/volumes');
    // Some volumes are absent from Google's field-specific index despite matching in full-text search.
    const terms = [query, publisher, isbn && (query || publisher ? `isbn:${isbn}` : isbn)].filter(Boolean);
    url.searchParams.set('q', terms.join(' '));
    url.searchParams.set('key', key);
    url.searchParams.set('maxResults', '40');
    if (language !== 'all') url.searchParams.set('langRestrict', language === 'ind' ? 'id' : 'en');
    const requestGoogle = (target: URL) => fetch(target, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    const response = await requestGoogle(url);
    if (response.status === 429) return NextResponse.json({ error: 'Kuota Google Books habis. Coba lagi nanti atau gunakan Open Library.' }, { status: 429 });
    if (!response.ok) return NextResponse.json({ error: 'Google Books menolak permintaan. Periksa API key dan pastikan Books API sudah diaktifkan.' }, { status: 502 });
    let data = await response.json();
    const matchesIsbn = (item: Volume) => item.volumeInfo?.industryIdentifiers?.some(x => x.identifier.replace(/[-\s]/g, '').toUpperCase() === isbn);
    // Google sometimes ignores an ISBN-only search and returns another edition. Use the title it suggests for a more precise second query.
    if (isbn && !query && !publisher && data.items?.length && !data.items.some(matchesIsbn)) {
      const suggestedTitle = data.items[0].volumeInfo?.title;
      if (suggestedTitle) {
        const refinedUrl = new URL(url);
        refinedUrl.searchParams.set('q', `${suggestedTitle} isbn:${isbn}`);
        try {
          const refined = await requestGoogle(refinedUrl);
          if (refined.ok) {
            const refinedData = await refined.json();
            if (refinedData.items?.some(matchesIsbn)) data = refinedData;
          }
        } catch { /* Keep the initial results and show the user a warning. */ }
      }
    }
    const warning = isbn && data.items?.length && !data.items.some(matchesIsbn) ? 'Google belum menemukan ISBN yang sama. Periksa ISBN pada setiap hasil atau coba sumber lain.' : '';
    return NextResponse.json({ warning, books: (data.items || []).map((item: Volume) => {
      const info = item.volumeInfo || {};
      const identifiers = info.industryIdentifiers || [];
      return { key: item.id, source: 'google', title: info.title || '', author: (info.authors || []).join(', '), published: info.publishedDate?.slice(0, 4) || '', description: info.description || '', cover: (info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:'), editionPublisher: info.publisher || '', editionLanguage: info.language || '', editionIsbn: identifiers.find(x => isbn && x.identifier.replace(/[-\s]/g, '').toUpperCase() === isbn)?.identifier || identifiers.find(x => x.type === 'ISBN_13')?.identifier || identifiers.find(x => x.type === 'ISBN_10')?.identifier || '', googleLink: `https://books.google.com/books?id=${encodeURIComponent(item.id)}` };
    }) });
  } catch { return NextResponse.json({ error: 'Google Books tidak dapat dihubungi. Periksa koneksi lalu coba lagi.' }, { status: 502 }); }
}
