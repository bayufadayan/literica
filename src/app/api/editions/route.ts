import { NextResponse } from 'next/server';
import { matchesEdition } from '@/lib/edition-filter.mjs';

type Edition = { key?: string; title?: string; covers?: number[]; languages?: { key: string }[]; publishers?: string[]; publish_date?: string; isbn_13?: string[]; isbn_10?: string[] };

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const work = params.get('work') || '';
  const page = Number(params.get('page') || 0);
  const language = params.get('language') || 'ind';
  const publisher = (params.get('publisher') || '').trim().toLocaleLowerCase('id-ID');
  const isbn = (params.get('isbn') || '').replace(/[-\s]/g, '').toUpperCase();
  if (!/^OL\d+W$/.test(work) || !Number.isInteger(page) || page < 0 || page > 1000 || !['ind', 'eng', 'all'].includes(language) || publisher.length > 120 || !/^[0-9X]{0,13}$/.test(isbn)) return NextResponse.json({ error: 'Pencarian edisi tidak valid. Periksa ISBN.' }, { status: 400 });
  try {
    const url = new URL(`https://openlibrary.org/works/${work}/editions.json`);
    url.searchParams.set('limit', '100');
    url.searchParams.set('offset', String(page * 100));
    const response = await fetch(url, { headers: { 'User-Agent': 'Literica personal reading tracker (https://openlibrary.org)' }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error();
    const data = await response.json();
    const editions = (data.entries || []).filter((edition: Edition) => matchesEdition(edition, language, publisher, isbn)).map((edition: Edition) => ({
      key: edition.key || '', title: edition.title || '',
      cover: edition.covers?.[0] && edition.covers[0] > 0 ? `https://covers.openlibrary.org/b/id/${edition.covers[0]}-M.jpg` : '',
      languages: (edition.languages || []).map(language => language.key.split('/').pop() || ''),
      publisher: edition.publishers?.join(', ') || '', published: edition.publish_date || '',
      isbn: edition.isbn_13?.[0] || edition.isbn_10?.[0] || ''
    }));
    return NextResponse.json({ editions, hasMore: (page + 1) * 100 < (data.size || 0) });
  } catch { return NextResponse.json({ error: 'Edisi tidak dapat dimuat. Coba lagi atau gunakan URL sampul manual.' }, { status: 502 }); }
}
