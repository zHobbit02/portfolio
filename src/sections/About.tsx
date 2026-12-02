import { useRef } from 'react';
import { useScrollProgress } from '../components/useScrollProgress';
import { useT } from '../i18n/useT';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './About.module.css';

/** Big statement whose words light up one by one as the reader scrolls through it. */
export function About() {
  const t = useT();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  // tracks the text itself: every word is lit by the time its last line is on screen
  const progress = useScrollProgress(ref, 0.95, !reduced);
  const words = t('about.text').split(' ');
  // ease-in: lights slowly while the text comes into view, then accelerates to finish as the last line lands
  const lit = Math.round(words.length * Math.min(1, (progress / 0.95) ** 2.2));

  return (
    <section id="about" className={styles.about} aria-labelledby="about-tag">
      <p id="about-tag" className={styles.tag}>{t('about.tag')}</p>
      <p ref={ref} className={styles.text}>
        {words.map((w, i) => (
          <span key={i} className={styles.word} data-lit={i < lit}>{w} </span>
        ))}
      </p>
    </section>
  );
}
