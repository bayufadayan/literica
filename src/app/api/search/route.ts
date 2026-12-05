import { NextResponse } from 'next/server';
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const q = (params.get('q') || '').trim();
  const language = params.get('language') || 'ind';
  const publisher = (params.get('publisher') || '').trim();
  const isbn = (params.get('isbn') || '').replace(/[-\s]/g, '').toUpperCase();
  if (!['ind', 'eng', 'all'].includes(language) || publisher.length > 120 || q.length > 200 || !/^[0-9X]{0,13}$/.test(isbn)) return NextResponse.json({ error: 'Filter pencarian tidak valid. Periksa ISBN.' }, { status: 400 });
  if (!q && !publisher && !isbn) return NextResponse.json({ books: [] });
  try {
    const url = new URL('https://openlibrary.org/search.json');
    const escape = (value: string) => value.replace(/([+\-!(){}\[\]^"~*?:\\/]|&&|\|\|)/g, '\\$1');
    const terms = [q && `(${escape(q)})`, language !== 'all' && `language:${language}`, publisher && `publisher:"${escape(publisher)}"`, isbn && `isbn:${isbn}`].filter(Boolean);
    url.searchParams.set('q', terms.join(' AND ')); url.searchParams.set('limit', '12'); url.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i');
    const response = await fetch(url, { headers: { 'User-Agent': 'Literica personal reading tracker (https://openlibrary.org)' }, next: { revalidate: 3600 } });
    if (!response.ok) throw new Error();
    const data = await response.json();
    return NextResponse.json({ books: (data.docs || []).map((x: { key: string; title: string; author_name?: string[]; first_publish_year?: number; cover_i?: number }) => ({ key: x.key, title: x.title, author: x.author_name?.join(', ') || '', published: x.first_publish_year ? String(x.first_publish_year) : '', cover: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : '' })) });
  } catch { return NextResponse.json({ error: 'Pencarian tidak tersedia. Coba lagi atau tambahkan buku manual.' }, { status: 502 }); }
}
