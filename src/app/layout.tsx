import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Literica — ruang untuk cerita', description: 'Rumah kecil untuk perjalanan membacamu.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="id" suppressHydrationWarning><body>{children}</body></html>; }
