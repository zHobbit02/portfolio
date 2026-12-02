import type { DiagramNode } from '../content/projects';
import styles from './ArchDiagram.module.css';

/** Linear architecture diagram: boxes joined by cables, left to right (top to bottom on mobile). */
export function ArchDiagram({ nodes, label }: { nodes: DiagramNode[]; label: string }) {
  return (
    <figure className={styles.fig}>
      <svg role="img" aria-label={`${label}: ${nodes.map((n) => n.label).join(' → ')}`} className={styles.sr} />
      <ol className={styles.chain} aria-hidden="true">
        {nodes.map((n, i) => (
          <li key={n.id} className={styles.item}>
            <span className={styles.box}>{n.label}</span>
            {i < nodes.length - 1 && <span className={styles.cable} />}
          </li>
        ))}
      </ol>
    </figure>
  );
}
