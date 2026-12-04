'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { BolaoStateResponse } from './types';

/**
 * Busca GET /api/state a cada `intervalMs`. Falhas transitórias mantêm o último estado bom.
 * `applyState` permite aplicar na hora o estado devolvido por uma mutação do admin.
 */
export function useBolaoState(intervalMs = 2000) {
  const [state, setState] = useState<BolaoStateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as BolaoStateResponse;
      if (mounted.current) {
        setState(data);
        setError(null);
      }
    } catch (err) {
      if (mounted.current) setError(err instanceof Error ? err.message : 'Falha de rede');
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const id = window.setInterval(() => void refresh(), intervalMs);
    return () => {
      mounted.current = false;
      window.clearInterval(id);
    };
  }, [refresh, intervalMs]);

  const applyState = useCallback((next: BolaoStateResponse) => {
    setState(next);
    setError(null);
  }, []);

  return { state, error, refresh, applyState };
}

const BURST_MS = 5000;
const BANNER_MS = 9000;
const FRESH_EVENT_MS = 10_000;

/**
 * Acompanha `lastEvent.seq`. Quando ele sobe, liga o galope turbo por 5 s e o banner do
 * prêmio por 9 s. No primeiro carregamento só anima se o evento tiver menos de 10 s.
 */
export function useOverlayEvents(state: BolaoStateResponse | null) {
  const [showEventBurst, setShowEventBurst] = useState(false);
  const [showAwardBanner, setShowAwardBanner] = useState(false);
  const lastSeenSeq = useRef<number | null>(null);
  const burstTimer = useRef<number | null>(null);
  const bannerTimer = useRef<number | null>(null);

  const seq = state?.lastEvent?.seq ?? 0;
  const timestamp = state?.lastEvent?.timestamp ?? null;
  const hasState = state != null;

  useEffect(() => {
    if (!hasState) return;

    const trigger = () => {
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
      setShowEventBurst(true);
      setShowAwardBanner(true);
      burstTimer.current = window.setTimeout(() => setShowEventBurst(false), BURST_MS);
      bannerTimer.current = window.setTimeout(() => setShowAwardBanner(false), BANNER_MS);
    };

    if (lastSeenSeq.current === null) {
      lastSeenSeq.current = seq;
      if (seq > 0 && timestamp) {
        const age = Date.now() - Date.parse(timestamp);
        if (Number.isFinite(age) && age >= -FRESH_EVENT_MS && age < FRESH_EVENT_MS) trigger();
      }
      return;
    }

    if (seq > lastSeenSeq.current) {
      lastSeenSeq.current = seq;
      trigger();
    } else if (seq < lastSeenSeq.current) {
      // Banco zerado ou recriado: acompanha sem animar.
      lastSeenSeq.current = seq;
    }
  }, [hasState, seq, timestamp]);

  useEffect(
    () => () => {
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
      if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    },
    [],
  );

  return { showEventBurst, showAwardBanner };
}
