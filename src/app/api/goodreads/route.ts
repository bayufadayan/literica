import { NextResponse } from 'next/server';
import { goodreadsEditionUrl, parseGoodreadsBook } from '@/lib/goodreads.mjs';

export async function POST(req: Request) {
  let input: unknown;
  try { input = (await req.json()).url; } catch { return NextResponse.json({ error: 'Tautan tidak valid.' }, { status: 400 }); }
  const initial = typeof input === 'string' ? goodreadsEditionUrl(input) : null;
  if (!initial) return NextResponse.json({ error: 'Masukkan tautan halaman edisi Goodreads yang berawalan https://www.goodreads.com/book/show/.' }, { status: 400 });
  try {
    let target = initial;
    let response: Response | undefined;
    for (let redirects = 0; redirects <= 2; redirects++) {
      response = await fetch(target, { redirect: 'manual', headers: { 'User-Agent': 'Literica personal book tracker', Accept: 'text/html' }, signal: AbortSignal.timeout(15000), cache: 'no-store' });
      if (response.status < 300 || response.status >= 400) break;
      const location = response.headers.get('location');
      const next = location ? goodreadsEditionUrl(new URL(location, target).href) : null;
      if (!next || next.match(/\/book\/show\/(\d+)/)?.[1] !== initial.match(/\/book\/show\/(\d+)/)?.[1]) throw new Error('Tautan dialihkan ke halaman yang tidak didukung.');
      target = next;
    }
    if (response?.status === 202 || response?.status === 403 || response?.status === 429) return NextResponse.json({ error: 'Goodreads membatasi akses otomatis. Buka halaman bukunya langsung dan masukkan detail secara manual.' }, { status: 503 });
    if (!response?.ok || !response.body) return NextResponse.json({ error: 'Goodreads tidak dapat diakses. Coba lagi atau isi buku secara manual.' }, { status: 502 });
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 3_000_000) { await reader.cancel(); return NextResponse.json({ error: 'Halaman terlalu besar untuk dibaca.' }, { status: 502 }); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let position = 0;
    for (const chunk of chunks) { bytes.set(chunk, position); position += chunk.byteLength; }
    const editionId = initial.match(/\/book\/show\/(\d+)/)?.[1];
    const book = parseGoodreadsBook(new TextDecoder().decode(bytes), editionId);
    if (!book) return NextResponse.json({ error: 'Data edisi tidak ditemukan pada halaman Goodreads. Coba tautan edisi lain atau isi manual.' }, { status: 422 });
    return NextResponse.json({ book });
  } catch { return NextResponse.json({ error: 'Goodreads tidak dapat dihubungi atau membatasi akses. Coba lagi atau isi buku secara manual.' }, { status: 502 }); }
}
