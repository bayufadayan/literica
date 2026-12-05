import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get('key') || '';
  if (!/^\/works\/OL\d+W$/.test(key)) return NextResponse.json({ error: 'Karya tidak valid.' }, { status: 400 });
  try {
    const response = await fetch(`https://openlibrary.org${key}.json`, { headers: { 'User-Agent': 'Literica personal reading tracker (https://openlibrary.org)' }, next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Open Library tidak dapat dihubungi.');
    const data = await response.json();
    const description = typeof data.description === 'string' ? data.description : typeof data.description?.value === 'string' ? data.description.value : '';
    return NextResponse.json({ description });
  } catch { return NextResponse.json({ error: 'Sinopsis tidak dapat dimuat. Kamu tetap bisa mengisinya sendiri.' }, { status: 502 }); }
}
