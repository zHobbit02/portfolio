import { LangToggle } from '../components/LangToggle';
import { fixed } from '../content/dictionary';
import { useT } from '../i18n/useT';
import styles from './Hero.module.css';

export function Hero() {
  const t = useT();
  return (
    <header className={styles.hero}>
      <nav className={styles.bar}>
        <a className={styles.brand} href="#top">{fixed.name}</a>
        <div className={styles.links}>
          <a href="#about">{t('nav.about')}</a>
          <a href="#projects">{t('nav.projects')}</a>
          <a href="#career">{t('nav.career')}</a>
          <a href="#contact">{t('nav.contact')}</a>
          <LangToggle />
        </div>
      </nav>

      <h1 className={styles.word} id="top">
        <span>Victor</span> <span>Holanda</span>
      </h1>

      <div className={styles.stage} />

      <div className={styles.foot}>
        <p className={styles.tagline}>{fixed.tagline}</p>
        <p className={styles.phrase}>
          <span className={styles.dot} aria-hidden="true" />
          {fixed.phrase}
        </p>
      </div>
    </header>
  );
}
