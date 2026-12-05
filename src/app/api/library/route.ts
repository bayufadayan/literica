import { NextResponse } from 'next/server';

async function request(method: 'GET' | 'POST', body?: unknown) {
  const url = process.env.GOOGLE_SCRIPT_URL;
  if (!url) return NextResponse.json({ ok: false, error: 'Hubungkan Google Sheet terlebih dahulu. Lihat panduan setup di README.' }, { status: 503 });
  try {
    const response = await fetch(url, { method, ...(body ? { body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' } } : {}), cache: 'no-store', redirect: 'follow' });
    if (!response.ok) throw new Error('Backend tidak merespons.');
    return NextResponse.json(await response.json());
  } catch { return NextResponse.json({ ok: false, error: 'Tidak dapat menghubungi Google Apps Script. Periksa URL dan deployment.' }, { status: 502 }); }
}
export async function GET() { return request('GET'); }
export async function POST(req: Request) { try { return request('POST', await req.json()); } catch { return NextResponse.json({ ok: false, error: 'Permintaan tidak valid.' }, { status: 400 }); } }
