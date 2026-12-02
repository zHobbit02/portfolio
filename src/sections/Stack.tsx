import type { CSSProperties } from 'react';
import { logos, monogram } from '../content/logos';
import { stack } from '../content/profile';
import { useLang, useT } from '../i18n/useT';
import styles from './Stack.module.css';

export function Stack() {
  const t = useT();
  const { lang } = useLang();
  return (
    <section id="stack" className={styles.stack} aria-labelledby="stack-title">
      <h2 id="stack-title" className={styles.title}>{t('stack.title')}</h2>
      <div className={styles.groups}>
        {stack.map((g) => (
          <div key={g.id} className={styles.group}>
            <h3>{g.title[lang]}</h3>
            <ul>
              {g.items.map((name) => {
                const logo = logos[name];
                return (
                  <li key={name} style={{ '--brand': logo ? `#${logo.hex}` : 'var(--accent)' } as CSSProperties}>
                    <span className={styles.icon} aria-hidden="true">
                      {logo ? (
                        <svg viewBox="0 0 24 24"><path d={logo.path} /></svg>
                      ) : (
                        <span className={styles.mono}>{monogram(name)}</span>
                      )}
                    </span>
                    {name}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
