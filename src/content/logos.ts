import {
  siC, siCss, siDocker, siGit, siGithubactions, siHtml5, siJavascript, siMysql, siN8n, siOpenjdk, siPostgresql,
  siPython, siReact, siSpringboot, siSupabase, siTailwindcss, siThreedotjs, siTypescript, siVite,
} from 'simple-icons';

export type Logo = { path: string; hex: string };

/** Brand marks from Simple Icons (CC0). Tools without one fall back to a lettered tile. */
export const logos: Record<string, Logo> = {
  TypeScript: siTypescript, JavaScript: siJavascript, Java: siOpenjdk, Python: siPython, C: siC, SQL: siMysql,
  HTML: siHtml5, CSS: siCss, React: siReact, Vite: siVite, Tailwind: siTailwindcss, 'Three.js': siThreedotjs,
  'Spring Boot': siSpringboot, PostgreSQL: siPostgresql, Supabase: siSupabase, n8n: siN8n, Docker: siDocker,
  Git: siGit, 'GitHub Actions': siGithubactions,
};

/** Two-letter monogram for tools without a logo, e.g. "Evolution API" → "EA". */
export function monogram(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
