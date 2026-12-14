import { useCallback, useEffect, useRef } from 'react';

/** Tidak ada gerakan/ketikan selama ini → dianggap tidak aktif. */
const IDLE_AFTER_MS = 60_000;
const TICK_MS = 1_000;

/**
 * Menghitung waktu aktif: tab terlihat DAN ada aktivitas (mouse, keyboard, scroll)
 * dalam 60 detik terakhir. `takeDelta()` mengembalikan waktu sejak pemanggilan
 * terakhir lalu mengosongkan hitungan.
 */
export function useActiveTime(enabled: boolean) {
  const accumulated = useRef(0);
  const lastActivity = useRef(Date.now());
  const lastTick = useRef(Date.now());

  useEffect(() => {
    if (!enabled) return;

    const markActive = () => {
      lastActivity.current = Date.now();
    };
    const events: (keyof WindowEventMap)[] = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'];
    events.forEach((e) => window.addEventListener(e, markActive, { passive: true }));

    lastTick.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTick.current;
      lastTick.current = now;
      const visible = document.visibilityState === 'visible';
      const recentlyActive = now - lastActivity.current < IDLE_AFTER_MS;
      if (visible && recentlyActive) accumulated.current += elapsed;
    }, TICK_MS);

    return () => {
      events.forEach((e) => window.removeEventListener(e, markActive));
      window.clearInterval(timer);
    };
  }, [enabled]);

  const takeDelta = useCallback(() => {
    const value = accumulated.current;
    accumulated.current = 0;
    return value;
  }, []);

  return { takeDelta };
}
