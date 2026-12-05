'use client';

import { useEffect, useRef, useState } from 'react';
import { isIsbnBarcode } from '@/lib/isbn.mjs';

type ZoomRange = { min: number; max: number; step: number };
type ZoomCapabilities = MediaTrackCapabilities & { zoom?: ZoomRange };
type ZoomSettings = MediaTrackSettings & { zoom?: number };
type ZoomConstraint = MediaTrackConstraintSet & { zoom?: number };

export default function IsbnScanner({ onDetected, onClose }: { onDetected: (isbn: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const onDetectedRef = useRef(onDetected);
  const [message, setMessage] = useState('Menyalakan kamera…');
  const [cameraId, setCameraId] = useState('');
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [zoomRange, setZoomRange] = useState<ZoomRange | null>(null);
  const [zoom, setZoom] = useState(1);
  onDetectedRef.current = onDetected;

  useEffect(() => {
    let cancelled = false;
    let detected = false;
    let rejectedCode = '';
    let controls: { stop: () => void } | undefined;

    async function start() {
      setFailed(false);
      setZoomRange(null);
      setMessage('Menyalakan kamera…');
      if (!navigator.mediaDevices?.getUserMedia) {
        setFailed(true);
        setMessage('Browser tidak dapat membuka kamera di alamat ini. Gunakan HTTPS atau localhost pada perangkat yang sama, atau ketik ISBN secara manual.');
        return;
      }

      try {
        const [{ BrowserMultiFormatOneDReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ]);
        if (cancelled || !videoRef.current) return;

        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.UPC_A]);
        const reader = new BrowserMultiFormatOneDReader(hints, { delayBetweenScanAttempts: 600 });
        const video: MediaTrackConstraints = cameraId
          ? { deviceId: { exact: cameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } };

        controls = await reader.decodeFromConstraints({ video, audio: false }, videoRef.current, (result, _error, scanner) => {
          const code = result?.getText().replace(/\s/g, '');
          if (cancelled || detected || !code) return;
          if (!isIsbnBarcode(code)) {
            if (rejectedCode !== code) {
              rejectedCode = code;
              setMessage(`Kode terbaca: ${code}, tetapi bukan ISBN-13 valid. Periksa barcode dan coba dekatkan kamera.`);
            }
            return;
          }
          detected = true;
          scanner.stop();
          onDetectedRef.current(code);
        });

        if (cancelled || detected) {
          controls.stop();
          return;
        }

        const stream = videoRef.current?.srcObject as MediaStream | null;
        trackRef.current = stream?.getVideoTracks()[0] ?? null;
        try {
          const capabilities = trackRef.current?.getCapabilities() as ZoomCapabilities | undefined;
          if (capabilities?.zoom && capabilities.zoom.max > capabilities.zoom.min) {
            const zoomSettings = trackRef.current?.getSettings() as ZoomSettings | undefined;
            setZoomRange(capabilities.zoom);
            setZoom(zoomSettings?.zoom ?? capabilities.zoom.min);
          }
        } catch { /* The camera may not expose zoom support. */ }

        setMessage('Dekatkan kamera sampai barcode memenuhi sebagian besar kotak. Tahan stabil dan hindari pantulan cahaya.');
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          if (!cancelled) setCameras(devices.filter(device => device.kind === 'videoinput'));
        } catch { /* The scanner can still work if the camera list is unavailable. */ }
      } catch (error) {
        if (cancelled) return;
        setFailed(true);
        const name = error instanceof Error ? error.name : '';
        setMessage(name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini di browser, lalu coba lagi.'
          : name === 'NotFoundError' || name === 'DevicesNotFoundError'
            ? 'Kamera tidak ditemukan. Sambungkan kamera atau ketik ISBN secara manual.'
            : name === 'NotReadableError' || name === 'TrackStartError'
              ? 'Kamera tidak dapat dibuka. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'
              : 'Kamera tidak dapat digunakan. Periksa izin kamera atau ketik ISBN secara manual.');
      }
    }

    void start();
    return () => {
      cancelled = true;
      controls?.stop();
      trackRef.current = null;
    };
  }, [cameraId, attempt]);

  function changeZoom(value: number) {
    setZoom(value);
    const track = trackRef.current;
    if (!track) return;
    void track.applyConstraints({ advanced: [{ zoom: value } as ZoomConstraint] }).catch(() => {
      setMessage('Kamera tidak dapat mengubah zoom. Dekatkan buku sampai barcode memenuhi sebagian besar kotak.');
    });
  }

  return (
    <section className="isbn-scanner" aria-label="Pemindai ISBN">
      <div className="scanner-header">
        <strong>Scan barcode ISBN</strong>
        <button type="button" className="text-button" onClick={onClose}>Tutup kamera</button>
      </div>
      <div className="scanner-preview">
        <video ref={videoRef} muted playsInline aria-label="Pratinjau kamera barcode" />
        <span aria-hidden="true" className="scanner-guide" />
      </div>
      <p role="status">{message}</p>
      {zoomRange && (
        <label className="scanner-zoom">
          Zoom kamera: {zoom.toFixed(1)}×
          <input
            type="range"
            min={zoomRange.min}
            max={zoomRange.max}
            step={zoomRange.step || 0.1}
            value={zoom}
            onChange={event => changeZoom(Number(event.target.value))}
          />
        </label>
      )}
      {cameras.length > 1 && (
        <label className="scanner-camera">Pilih kamera
          <select value={cameraId} onChange={event => setCameraId(event.target.value)}>
            <option value="">Otomatis (kamera belakang)</option>
            {cameras.map((camera, index) => <option key={camera.deviceId} value={camera.deviceId}>{camera.label || `Kamera ${index + 1}`}</option>)}
          </select>
        </label>
      )}
      {failed && <button type="button" className="secondary scanner-retry" onClick={() => setAttempt(value => value + 1)}>Coba kamera lagi</button>}
    </section>
  );
}
