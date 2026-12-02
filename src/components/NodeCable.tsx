import { useEffect, useRef, useState } from 'react';
import styles from './NodeCable.module.css';

/** n8n-style cable between two nodes. Draws itself once when scrolled into view, then stays still. */
export function NodeCable({ animate, from, to }: { animate: boolean; from: string; to: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(!animate);

  useEffect(() => {
    if (!animate || !ref.current || typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setDrawn(true); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [animate]);

  return (
    <div className={styles.row} aria-hidden="true">
      <span className={styles.node}>{from}</span>
      <svg ref={ref} className={styles.svg} viewBox="0 0 200 40" preserveAspectRatio="none">
        <path
          className={animate ? styles.anim : undefined}
          data-drawn={drawn}
          d="M0 20 C 60 20, 60 4, 100 20 S 140 36, 200 20"
          pathLength={1}
        />
      </svg>
      <span className={styles.node}>{to}</span>
    </div>
  );
}
