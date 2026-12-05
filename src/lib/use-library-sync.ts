'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyLibrary, type Library } from './types';
import { isLibrary, readLibraryCache, saveLibraryCache } from './library-cache';

type SyncState = 'loading' | 'syncing' | 'synced' | 'offline' | 'error';

export function useLibrarySync() {
  const [data, setData] = useState<Library>(emptyLibrary);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<SyncState>('loading');
  const [cacheAvailable, setCacheAvailable] = useState(true);
  const [hasData, setHasData] = useState(false);
  const mounted = useRef(false);
  const generation = useRef(0);
  const refreshInFlight = useRef(false);
  const writeInFlight = useRef(false);
  const retryAfterRefresh = useRef(false);

  const saveCache = useCallback((value: Library) => {
    void saveLibraryCache(value).then(() => { if (mounted.current) setCacheAvailable(true); }).catch(() => { if (mounted.current) setCacheAvailable(false); });
  }, []);

  const refresh = useCallback(async () => {
    if (!mounted.current) return;
    if (writeInFlight.current || refreshInFlight.current) { retryAfterRefresh.current = true; return; }
    refreshInFlight.current = true;
    const startedAt = generation.current;
    setSyncState('syncing');
    try {
      const response = await fetch('/api/library', { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      const result = await response.json();
      if (!response.ok || !result.ok || !isLibrary(result.data)) throw new Error('Data terbaru tidak tersedia.');
      if (!mounted.current || startedAt !== generation.current) return;
      setData(result.data); setHasData(true); setSyncState('synced');
      saveCache(result.data);
    } catch {
      if (mounted.current && startedAt === generation.current) setSyncState(navigator.onLine ? 'error' : 'offline');
    } finally {
      refreshInFlight.current = false;
      if (mounted.current && startedAt === generation.current) setLoading(false);
      if (mounted.current && retryAfterRefresh.current && !writeInFlight.current) { retryAfterRefresh.current = false; void refresh(); }
    }
  }, [saveCache]);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    const initialGeneration = generation.current;
    void (async () => {
      try {
        const cached = await readLibraryCache();
        if (active && mounted.current && cached && generation.current === initialGeneration) { setData(cached); setHasData(true); setLoading(false); }
      } catch { if (active && mounted.current) setCacheAvailable(false); }
      if (active && mounted.current) void refresh();
    })();
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    const onOnline = () => { void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) void refresh(); }, 60000);
    return () => { active = false; mounted.current = false; document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', onOnline); window.clearInterval(timer); };
  }, [refresh]);

  const startWrite = useCallback(() => { if (writeInFlight.current || refreshInFlight.current) return false; generation.current++; writeInFlight.current = true; return true; }, []);
  const acceptWrite = useCallback((value: unknown) => {
    if (!isLibrary(value)) throw new Error('Respons penyimpanan tidak valid.');
    if (mounted.current) { setData(value); setHasData(true); setLoading(false); setSyncState('synced'); }
    saveCache(value);
  }, [saveCache]);
  const finishWrite = useCallback((success: boolean) => {
    writeInFlight.current = false;
    if (!success || retryAfterRefresh.current) { retryAfterRefresh.current = false; void refresh(); }
  }, [refresh]);

  return { data, loading, syncState, cacheAvailable, hasData, refresh, startWrite, acceptWrite, finishWrite };
}
