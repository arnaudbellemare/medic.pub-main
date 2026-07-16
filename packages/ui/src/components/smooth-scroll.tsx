'use client';

import Lenis from 'lenis';
import { useEffect } from 'react';

export function SmoothScroll() {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | undefined;

    const syncMotionPreference = () => {
      lenis?.destroy();
      lenis = undefined;

      if (reducedMotion.matches) return;

      lenis = new Lenis({
        anchors: { duration: 1.05 },
        autoRaf: true,
        autoResize: true,
        autoToggle: true,
        lerp: 0.09,
        overscroll: true,
        smoothWheel: true,
        stopInertiaOnNavigate: true,
        syncTouch: false,
        touchMultiplier: 1,
        wheelMultiplier: 1
      });
    };

    syncMotionPreference();
    reducedMotion.addEventListener('change', syncMotionPreference);

    return () => {
      reducedMotion.removeEventListener('change', syncMotionPreference);
      lenis?.destroy();
    };
  }, []);

  return null;
}
