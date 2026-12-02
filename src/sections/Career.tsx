import { useRef } from 'react';
import { useScrollProgress } from '../components/useScrollProgress';
import { before, courses, jobs } from '../content/profile';
import { useLang, useT } from '../i18n/useT';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './Career.module.css';

/** Career and education as one timeline; a dot rides the line as you scroll. */
export function Career() {
  const t = useT();
  const { lang } = useLang();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(ref, 0.45, !reduced);
  const years = (start: string, end?: string) => (end ? `${start} – ${end}` : `${start} – ${t('career.now')}`);

  return (
    <section id="career" className={styles.career} aria-labelledby="career-title">
      <h2 id="career-title" className={styles.title}>{t('career.title')}</h2>
      <div className={styles.row}>
      <div ref={ref} className={styles.timeline} style={{ '--p': progress } as React.CSSProperties}>
        <span className={styles.line} aria-hidden="true"><span className={styles.dot} /></span>
        {jobs.map((j) => (
          <article key={j.id} className={styles.item}>
            <p className={styles.years}>{years(j.start, j.end)}</p>
            <div>
              <h3>{j.role[lang]}</h3>
              <p className={styles.org}>{j.org}</p>
              <p className={styles.body}>{j.body[lang]}</p>
            </div>
          </article>
        ))}
        <article className={styles.item}>
          <p className={styles.years}>2020 – 2026</p>
          <div>
            <h3>{t('career.before')}</h3>
            <ul className={styles.before}>
              {before.map((b) => (
                <li key={b.org}><span>{b.role[lang]}</span> · {b.org} <span className={styles.small}>{b.years}</span></li>
              ))}
            </ul>
          </div>
        </article>
      </div>

      <div className={styles.spot} data-gervas-spot aria-hidden="true" />
      </div>

      <h2 className={styles.subtitle}>{t('edu.title')}</h2>
      <div className={styles.edu}>
        {courses.map((c) => (
          <article key={c.id} className={styles.course}>
            <p className={styles.years}>{years(c.start, c.end)}</p>
            <h3>{c.title[lang]}</h3>
            <p className={styles.org}>{c.org}</p>
            <p className={styles.body}>{c.note[lang]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
