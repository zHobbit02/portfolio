import { NodeCable } from '../components/NodeCable';
import { fixed } from '../content/dictionary';
import { useLang, useT } from '../i18n/useT';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './Contact.module.css';

export function Contact() {
  const t = useT();
  const { lang } = useLang();
  const reduced = useReducedMotion();
  return (
    <footer id="contact" className={styles.contact} aria-labelledby="contact-title">
      <div className={styles.topRow}>
      <div className={styles.top}>
        <h2 id="contact-title" className={styles.title}>{t('contact.title')}</h2>
        <p className={styles.lead}>{t('contact.lead')}</p>
        <div className={styles.cable}><NodeCable animate={!reduced} from={t('cable.you')} to="Victor" /></div>
      </div>
      <div className={styles.spot} data-gervas-spot aria-hidden="true" />
      </div>
      <ul className={styles.links}>
        <li>
          <span className={styles.label}>{t('contact.email')}</span>
          <a href={'mailto:' + fixed.email}>{fixed.email}</a>
        </li>
        <li>
          <span className={styles.label}>LinkedIn</span>
          <a href={fixed.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn · Victor Holanda ↗</a>
        </li>
        <li>
          <span className={styles.label}>GitHub</span>
          <a href={fixed.github} target="_blank" rel="noopener noreferrer">GitHub · zHobbit02 ↗</a>
        </li>
        <li>
          <span className={styles.label}>Instagram</span>
          <a href={fixed.instagram} target="_blank" rel="noopener noreferrer">Instagram · @_holandav ↗</a>
        </li>
      </ul>
      {/* generated from the same content as the site: npm run cv */}
      <a className={styles.cv} href={`${import.meta.env.BASE_URL}cv/victor-holanda-cv-${lang}.pdf`} download>
        {t('contact.cv')} <span aria-hidden="true">↓</span>
      </a>
      <p className={styles.small}>© {new Date().getFullYear()} · {t('footer.built')}</p>
    </footer>
  );
}
