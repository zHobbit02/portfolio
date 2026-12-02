import { useEffect, useRef, useState } from 'react';
import { hasWebGL } from '../three/hasWebGL';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './Backdrop.module.css';

const BASE = import.meta.env.BASE_URL;
export const BACKDROP_URL = `${BASE}models/backdrop.webp`;

/**
 * The chest tattoo as the hero, in 3D: a glowing red dome on its platform, a crater of broken blocks and a
 * city around it, seen from above like the Akira poster, rendered as lit, pulsing ASCII with bloom.
 * The tattoo keeps its size; scenery grown from its own strokes fills the rest of the hero. Live point field
 * that reacts to the cursor; a still image if WebGL is unavailable.
 * The layer runs from the top of the page to the "O que eu faço" section: the canvas stays pinned while the
 * reader scrolls through "Sobre", and the camera pans down to the ground in front of it.
 */
export function Backdrop() {
  const reduced = useReducedMotion();
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (failed || !canvas.current) return;
    let disposed = false;
    let field: { dispose(): void; setVisible(v: boolean): void; setPan?(px: number): void } | undefined;
    let io: IntersectionObserver | undefined;
    const pan = () => {
      if (canvas.current && layer.current)
        field?.setPan?.(canvas.current.getBoundingClientRect().top - layer.current.getBoundingClientRect().top);
    };
    const fit = () => {
      const end = document.getElementById('services');
      if (layer.current) layer.current.style.height = end ? `${end.getBoundingClientRect().top + window.scrollY}px` : '';
      pan();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    window.addEventListener('scroll', pan, { passive: true });
    fit();
    (async () => {
      try {
        const { HeroScene } = await import('../three/heroScene');
        if (disposed || !canvas.current) return;
        const css = getComputedStyle(document.documentElement);
        field = new HeroScene(canvas.current, {
          motion: !reduced,
          color: css.getPropertyValue('--accent').trim() || '#e3262f',
        });
        io = new IntersectionObserver(([e]) => field?.setVisible(e.isIntersecting));
        io.observe(canvas.current);
        fit();
        setReady(true);
      } catch {
        if (!disposed) setFailed(true);
      }
    })();
    return () => {
      disposed = true;
      ro.disconnect();
      window.removeEventListener('scroll', pan);
      io?.disconnect();
      field?.dispose();
    };
  }, [failed, reduced]);

  if (failed) {
    return (
      <div className={styles.still} aria-hidden="true">
        <img src={BACKDROP_URL} alt="" decoding="async" />
      </div>
    );
  }
  return (
    <div ref={layer} className={styles.layer} aria-hidden="true">
      <canvas ref={canvas} className={styles.field} data-ready={ready} aria-hidden="true" />
    </div>
  );
}
