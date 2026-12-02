import { useLang, useT } from '../i18n/useT';
import styles from './LangToggle.module.css';

export function LangToggle() {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <div className={styles.toggle} role="group" aria-label={t('lang.switch')}>
      {(['pt', 'en'] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
