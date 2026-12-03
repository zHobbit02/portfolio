/**
 * Builds the downloadable CV (PT and EN) from the same content the site shows, so the two never drift.
 * Writes an HTML page per language and prints it to PDF with headless Edge/Chrome.
 *
 * Usage: npm run cv
 * Output: public/cv/victor-holanda-cv-pt.pdf, public/cv/victor-holanda-cv-en.pdf
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dictionary, fixed, type Lang } from '../src/content/dictionary';
import { before, courses, jobs, services, stack } from '../src/content/profile';
import { projects } from '../src/content/projects';

const SITE = 'https://zhobbit02.github.io/portfolio/';

const L = {
  pt: {
    summary: 'Resumo', experience: 'Experiência', projects: 'Projetos', more: 'Outros projetos', education: 'Formação',
    skills: 'Tecnologias', before: 'Antes da tecnologia', now: 'atual',
  },
  en: {
    summary: 'Summary', experience: 'Experience', projects: 'Projects', more: 'Other projects', education: 'Education',
    skills: 'Skills', before: 'Before tech', now: 'present',
  },
} as const;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function page(lang: Lang): string {
  const t = (k: string) => (dictionary[lang] as Record<string, string>)[k] ?? (dictionary.pt as Record<string, string>)[k] ?? k;
  const l = L[lang];
  const main = projects.filter((p) => p.tier === 'main');
  const support = projects.filter((p) => p.tier === 'support');
  const links = [
    `<a href="mailto:${fixed.email}">${fixed.email}</a>`,
    `<a href="${fixed.linkedin}">${bare(fixed.linkedin)}</a>`,
    `<a href="${fixed.github}">${bare(fixed.github)}</a>`,
    `<a href="${SITE}">${bare(SITE)}</a>`,
  ].join('<span class="sep">·</span>');

  return `<!DOCTYPE html>
<html lang="${lang === 'pt' ? 'pt-BR' : 'en'}">
<head>
<meta charset="utf-8">
<title>${esc(fixed.name)} — CV</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,700..900&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=block" rel="stylesheet">
<style>
  @page { size: A4; margin: 10mm 13mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 8.7pt/1.33 Inter, system-ui, sans-serif; color: #141414; }
  a { color: inherit; text-decoration: none; }
  header { border-bottom: 2.5pt solid #e3262f; padding-bottom: 7pt; margin-bottom: 6pt; }
  h1 { margin: 0; font: 900 25pt/1 Archivo, sans-serif; font-stretch: 125%; text-transform: uppercase; letter-spacing: -0.01em; }
  .tagline { margin: 5pt 0 4pt; font-weight: 600; font-size: 10.5pt; }
  .links { font-size: 8.4pt; color: #444; }
  .links a { white-space: nowrap; }
  .sep { margin: 0 5pt; color: #e3262f; }
  h2 {
    margin: 7pt 0 3.5pt; font: 500 7.6pt/1 'JetBrains Mono', monospace; text-transform: uppercase; letter-spacing: 0.14em; color: #e3262f;
    break-after: avoid;
  }
  p { margin: 0; }
  .item { margin-bottom: 3.5pt; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 10pt; align-items: baseline; }
  .row b { font-weight: 600; font-size: 10pt; }
  .when { font: 500 8pt 'JetBrains Mono', monospace; color: #666; white-space: nowrap; }
  .muted { color: #444; }
  .stack { font: 500 7.8pt 'JetBrains Mono', monospace; color: #666; margin-top: 1.5pt; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3pt 14pt; }
  .skills { display: grid; grid-template-columns: 1fr 1fr; gap: 1pt 14pt; }
  .skills b { font-weight: 600; }
  .before { color: #444; }
</style>
</head>
<body>
<header>
  <h1>${esc(fixed.name)}</h1>
  <p class="tagline">${esc(t('hero.tagline'))}</p>
  <p class="links">${links}</p>
</header>

<h2>${l.summary}</h2>
<p>${esc(t('about.text'))} ${esc(t('contact.lead'))}</p>

<h2>${l.experience}</h2>
${jobs.map((j) => `<div class="item">
  <div class="row"><b>${esc(j.role[lang])} · ${esc(j.org === 'Clientes' && lang === 'en' ? 'Clients' : j.org)}</b><span class="when">${j.start} – ${j.end ?? l.now}</span></div>
  <p class="muted">${esc(j.body[lang])}</p>
</div>`).join('\n')}

<h2>${l.projects}</h2>
${main.map((p) => `<div class="item">
  <div class="row"><b>${esc(p.name)}</b><a class="when" href="${p.repo}">${esc(bare(p.repo))}</a></div>
  <p class="muted">${esc(p.summary[lang])}</p>
  <p class="stack">${p.stack.map(esc).join(' · ')}</p>
</div>`).join('\n')}
<div class="item"><p class="muted"><b>${l.more}:</b> ${support.map((p) => `${esc(p.name)} (${esc(p.summary[lang].replace(/\.$/, ''))})`).join('; ')}.</p></div>

<h2>${t('services.title')}</h2>
<div class="grid">
${services.map((s) => `<div class="item"><b>${esc(s.title[lang])}.</b> <span class="muted">${esc(s.body[lang])}</span></div>`).join('\n')}
</div>

<h2>${l.education}</h2>
${courses.map((c) => `<div class="item">
  <div class="row"><b>${esc(c.title[lang])} · ${esc(c.org)}</b><span class="when">${c.end ? (c.end === c.start ? c.start : `${c.start} – ${c.end}`) : `${c.start} – ${l.now}`}</span></div>
  <p class="muted">${esc(c.note[lang])}</p>
</div>`).join('\n')}

<h2>${l.skills}</h2>
<div class="skills">
${stack.map((g) => `<div><b>${esc(g.title[lang])}:</b> ${g.items.map(esc).join(', ')}</div>`).join('\n')}
</div>

<h2>${l.before}</h2>
<p class="before">${before.map((b) => `${esc(b.role[lang])}, ${esc(b.org)} (${esc(b.years)})`).join(' · ')}</p>
</body>
</html>`;
}

function browser(): string {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean) as string[];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('No Chrome/Edge found: set CHROME_PATH');
  return found;
}

const out = resolve('public/cv');
mkdirSync(out, { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'cv-'));
const exe = browser();
for (const lang of ['pt', 'en'] as const) {
  const html = join(work, `cv-${lang}.html`);
  writeFileSync(html, page(lang), 'utf8');
  const pdf = join(out, `victor-holanda-cv-${lang}.pdf`);
  execFileSync(exe, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=8000',
    `--user-data-dir=${join(work, 'profile')}`, `--print-to-pdf=${pdf}`, pathToFileURL(html).href,
  ], { stdio: 'ignore' });
  console.log('wrote', pdf);
}
