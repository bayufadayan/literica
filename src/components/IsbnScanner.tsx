'use client';

import { useEffect, useRef, useState } from 'react';
import { isIsbnBarcode } from '@/lib/isbn.mjs';

export default function IsbnScanner({ onDetected, onClose }: { onDetected: (isbn: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [message, setMessage] = useState('Menyalakan kamera…');
  onDetectedRef.current = onDetected;

  useEffect(() => {
    let cancelled = false;
    let detected = false;
    let controls: { stop: () => void } | undefined;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMessage('Kamera tidak tersedia. Gunakan HTTPS atau localhost, atau ketik ISBN secara manual.');
        return;
      }
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        if (cancelled || !videoRef.current) return;
        const reader = new BrowserMultiFormatReader();
        controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } }, audio: false }, videoRef.current, (result, _error, scanner) => {
          const isbn = result?.getText();
          if (cancelled || detected || !isbn || !isIsbnBarcode(isbn)) return;
          detected = true;
          scanner.stop();
          onDetectedRef.current(isbn);
        });
        if (cancelled || detected) controls.stop();
        else setMessage('Arahkan kamera ke barcode ISBN di belakang buku.');
      } catch (error) {
        if (cancelled) return;
        setMessage(error instanceof Error && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
          ? 'Izin kamera ditolak. Izinkan kamera di browser atau ketik ISBN secara manual.'
          : 'Kamera tidak dapat digunakan. Periksa izin atau ketik ISBN secara manual.');
      }
    }

    void start();
    return () => { cancelled = true; controls?.stop(); };
  }, []);

  return <section className="isbn-scanner" aria-label="Pemindai ISBN"><div className="scanner-header"><strong>Scan barcode ISBN</strong><button type="button" className="text-button" onClick={onClose}>Tutup kamera</button></div><div className="scanner-preview"><video ref={videoRef} muted playsInline aria-label="Pratinjau kamera barcode" /><span aria-hidden="true" className="scanner-guide" /></div><p role="status">{message}</p></section>;
}
