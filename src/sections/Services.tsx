import { useState } from 'react';
import { services } from '../content/profile';
import { useLang, useT } from '../i18n/useT';
import styles from './Services.module.css';

/** What I do: one open card at a time, the rest folded to their titles. */
export function Services() {
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(services[0].id);
  return (
    <section id="services" className={styles.services} aria-labelledby="services-title">
      <h2 id="services-title" className={styles.title}>{t('services.title')}</h2>
      <div className={styles.list}>
        {services.map((s, i) => {
          const isOpen = open === s.id;
          return (
            <article key={s.id} className={styles.card} data-open={isOpen}>
              <button className={styles.head} aria-expanded={isOpen} aria-controls={`svc-${s.id}`} onClick={() => setOpen(s.id)}>
                <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title[lang]}</h3>
                <span className={styles.chev} aria-hidden="true">+</span>
              </button>
              <div id={`svc-${s.id}`} className={styles.body} hidden={!isOpen}>
                <p>{s.body[lang]}</p>
                <h4>{t('services.skills')}</h4>
                <ul>{s.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
