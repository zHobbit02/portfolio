import type { ReactNode } from 'react';
import { ArchDiagram } from '../components/ArchDiagram';
import { NodeCable } from '../components/NodeCable';
import { projects } from '../content/projects';
import { useLang, useT } from '../i18n/useT';
import { useReducedMotion } from '../three/useReducedMotion';
import styles from './Projects.module.css';

export function Projects({ intro }: { intro?: ReactNode }) {
  const t = useT();
  const { lang } = useLang();
  const reduced = useReducedMotion();
  const main = projects.filter((p) => p.tier === 'main');
  const support = projects.filter((p) => p.tier === 'support');

  return (
    <section id="projects" className={styles.section} aria-labelledby="projects-title">
      <div className={styles.head}>
        <h2 id="projects-title" className={styles.title}>{t('projects.title')}</h2>
      </div>

      {intro}

      <p className={styles.lead}>{t('projects.lead')}</p>
      <div className={styles.main}>
        {main.map((p, i) => (
          <article key={p.id} className={styles.card}>
            <span className={styles.index}>{String(i + 1).padStart(2, '0')}</span>
            <h3 className={styles.name}>{p.name}</h3>
            <p className={styles.summary}>{p.summary[lang]}</p>
            {p.diagram && (
              <div className={styles.block}>
                <h4 className={styles.label}>{t('projects.arch')}</h4>
                <ArchDiagram nodes={p.diagram} label={`${t('projects.arch')} ${p.name}`} />
              </div>
            )}
            <div className={styles.block}>
              <h4 className={styles.label}>{t('projects.stack')}</h4>
              <ul className={styles.chips}>{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <a className={styles.code} href={p.repo} target="_blank" rel="noopener noreferrer">
              {t('projects.code')} <span aria-hidden="true">↗</span>
            </a>
          </article>
        ))}
      </div>

      <div className={styles.cable}><NodeCable animate={!reduced} from={t('cable.main')} to={t('cable.more')} /></div>

      <h3 className={styles.supportTitle}>{t('projects.support')}</h3>
      <ul className={styles.support}>
        {support.map((p) => (
          <li key={p.id}>
            <article className={styles.row}>
              <h4 className={styles.rowName}>{p.name}</h4>
              <p className={styles.rowSummary}>{p.summary[lang]}</p>
              <a href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${t('projects.code')}: ${p.name}`}>GitHub ↗</a>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
