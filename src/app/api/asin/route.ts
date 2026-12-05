import { NextResponse } from 'next/server';

type Edition = { id: number; title?: string | null; isbn_13?: string | null; isbn_10?: string | null; release_date?: string | null; image?: { url?: string | null } | null; publisher?: { name?: string | null } | null; language?: { language?: string | null } | null; book?: { title?: string | null; contributions?: { author?: { name?: string | null } | null }[] | null } | null };

export async function GET(req: Request) {
  const asin = (new URL(req.url).searchParams.get('asin') || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(asin)) return NextResponse.json({ error: 'ASIN harus terdiri dari 10 huruf atau angka.' }, { status: 400 });
  const token = process.env.HARDCOVER_API_TOKEN?.trim();
  if (!token) return NextResponse.json({ error: 'Pencarian ASIN memerlukan token Hardcover. Ikuti panduan di README, lalu restart aplikasi.' }, { status: 503 });
  try {
    const response = await fetch('https://api.hardcover.app/v1/graphql', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: /^Bearer\s/i.test(token) ? token : `Bearer ${token}` },
      body: JSON.stringify({ query: `query FindEdition($asin: String!) { editions(where: { asin: { _eq: $asin } }, limit: 20) { id title isbn_13 isbn_10 release_date image { url } publisher { name } language { language } book { title contributions { author { name } } } } }`, variables: { asin } }),
      cache: 'no-store', signal: AbortSignal.timeout(12000),
    });
    if (response.status === 401 || response.status === 403) return NextResponse.json({ error: 'Token Hardcover ditolak. Periksa token dan izin read:catalog.' }, { status: 502 });
    if (!response.ok) return NextResponse.json({ error: 'Hardcover sedang tidak dapat dihubungi. Coba lagi.' }, { status: 502 });
    const data = await response.json();
    if (data.errors?.length) return NextResponse.json({ error: 'Pencarian Hardcover gagal. Periksa token dan izin read:catalog.' }, { status: 502 });
    return NextResponse.json({ books: (data.data?.editions || []).map((edition: Edition) => ({
      key: `hardcover-${edition.id}`, source: 'hardcover', title: edition.title || edition.book?.title || '',
      author: (edition.book?.contributions || []).map(item => item.author?.name).filter(Boolean).join(', '),
      cover: edition.image?.url || '', published: edition.release_date?.slice(0, 4) || '',
      editionPublisher: edition.publisher?.name || '', editionLanguage: edition.language?.language || '', editionIsbn: edition.isbn_13 || edition.isbn_10 || '',
    })) });
  } catch { return NextResponse.json({ error: 'Hardcover tidak dapat dihubungi. Periksa koneksi lalu coba lagi.' }, { status: 502 }); }
}
