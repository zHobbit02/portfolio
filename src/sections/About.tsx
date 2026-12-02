import { useRef } from 'react';
import { useScrollProgress } from '../components/useScrollProgress';
import { useT } from '../i18n/useT';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './About.module.css';

/** Big statement whose words light up one by one as the reader scrolls through it. */
export function About() {
  const t = useT();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const progress = useScrollProgress(ref, 0.35, !reduced);
  const words = t('about.text').split(' ');
  const lit = Math.round(progress * words.length * 1.15);

  return (
    <section id="about" ref={ref} className={styles.about} aria-labelledby="about-tag">
      <p id="about-tag" className={styles.tag}>{t('about.tag')}</p>
      <p className={styles.text}>
        {words.map((w, i) => (
          <span key={i} className={styles.word} data-lit={i < lit}>{w} </span>
        ))}
      </p>
    </section>
  );
}
