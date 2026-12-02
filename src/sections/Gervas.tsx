import { useEffect, useRef, useState } from 'react';
import type { Key } from '../content/dictionary';
import { useT } from '../i18n/useT';
import type { HeadLabel } from '../three/gervasHead';
import { hasWebGL } from '../three/hasWebGL';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './Gervas.module.css';

const BASE = import.meta.env.BASE_URL;
export const VOXELS_URL = `${BASE}models/gervas-voxels.bin`;
export const PROPS_URL = `${BASE}models/gervas-props.bin`;
export const GERVAS_FALLBACK_URL = `${BASE}models/gervas-fallback.webp`;

/** Gervas and Gervas Face, with the real voxel head rendered live ("em carne e pixels"). */
export function Gervas() {
  const t = useT();
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const section = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLElement>(null);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const [labels, setLabels] = useState<HeadLabel[]>([]);

  useEffect(() => {
    if (failed || !canvas.current) return;
    let disposed = false;
    let head: { dispose(): void; setVisible(v: boolean): void } | undefined;
    let io: IntersectionObserver | undefined;
    (async () => {
      try {
        const get = (url: string) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.arrayBuffer(); });
        const [{ GervasStage, parseVoxels, parseProps }, buf, propBuf] = await Promise.all([
          import('../three/gervasHead'), get(VOXELS_URL), get(PROPS_URL),
        ]);
        if (disposed || !canvas.current) return;
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e3262f';
        // live layout in viewport px: every [data-gervas-spot] on the page is an empty area the big head may
        // travel through; small heads appear around this block and keep off its text
        const layout = () => {
          const r = (el: Element) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
          return {
            // phones: the head stays in its own frame instead of travelling down the page
            spots: (window.innerWidth < 768 ? [spot.current!] : [...document.querySelectorAll('[data-gervas-spot]')]).map(r),
            avoid: [r(copy.current!), r(spot.current!)],
            spawn: section.current ? r(section.current) : null,
          };
        };
        head = new GervasStage(canvas.current, parseVoxels(buf), parseProps(propBuf), { motion: !reduced, accent, layout, onLabels: setLabels });
        // the head rides along the whole page, so it runs from the start (it waits off screen until its spot)
        head.setVisible(true);
      } catch {
        if (!disposed) setFailed(true);
      }
    })();
    return () => {
      disposed = true;
      io?.disconnect();
      head?.dispose();
    };
  }, [failed, reduced]);

  return (
    <div id="gervas" ref={section} className={styles.gervas} role="region" aria-labelledby="gervas-title">
      {!failed && <canvas ref={canvas} className={styles.canvas} role="img" aria-label={t('gervas.alt')} />}
      <div ref={copy} className={styles.copy}>
        <p className={styles.kicker}>{t('gervas.kicker')}</p>
        <h2 id="gervas-title" className={styles.title}>{t('gervas.title')}</h2>
        <p className={styles.lead}>{t('gervas.lead')}</p>
        <div className={styles.items}>
        <article className={styles.item}>
          <h3>{t('gervas.agent.title')}</h3>
          <p>{t('gervas.agent.body')}</p>
          <ol className={styles.features}>
            {(['gervas.agent.f1', 'gervas.agent.f2', 'gervas.agent.f3', 'gervas.agent.f4'] as const).map((k) => <li key={k}>{t(k)}</li>)}
          </ol>
          <ul><li>OpenClaw</li><li>Telegram</li><li>WhatsApp</li><li>Obsidian</li></ul>
        </article>
        <article className={styles.item}>
          <h3>{t('gervas.face.title')}</h3>
          <p>{t('gervas.face.body')}</p>
          <ol className={styles.features}>
            {(['gervas.face.f1', 'gervas.face.f2', 'gervas.face.f3', 'gervas.face.f4'] as const).map((k) => <li key={k}>{t(k)}</li>)}
          </ol>
          <ul><li>Electron</li><li>Three.js</li><li>whisper.cpp</li><li>Edge TTS</li></ul>
        </article>
        </div>
      </div>
      <figure ref={spot} className={styles.stage} data-gervas-spot>
        {failed && <img src={GERVAS_FALLBACK_URL} alt={t('gervas.alt')} className={styles.still} />}
      </figure>
      {!failed && !reduced && (
        <div className={styles.labels} aria-hidden="true">
          {labels.map((l) => (
            <span key={l.id} className={styles.state} data-main={l.main} style={{ left: l.x, top: l.y }}>
              <span className={styles.dot} data-state={l.key} /> {t(`gervas.e.${l.key}` as Key)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
