import { useEffect, useState, type RefObject } from 'react';

/**
 * 0 when the element's top reaches the bottom of the viewport, 1 when its bottom reaches `endAt`
 * (a fraction of the viewport height). Drives scroll-linked reveals.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, endAt = 0.5, enabled = true): number {
  const [p, setP] = useState(enabled ? 0 : 1);
  useEffect(() => {
    if (!enabled) { setP(1); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height + vh * (1 - endAt);
      setP(Math.min(1, Math.max(0, (vh - r.top) / total)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref, endAt, enabled]);
  return p;
}
