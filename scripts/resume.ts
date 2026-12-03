/**
 * Builds the downloadable CV (PT and EN) from the content the site shows, so the facts never drift:
 * jobs, dates, courses, projects, stack and links come from src/content. Only the prose is rewritten
 * here in a formal register (the site copy is conversational).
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
import { fixed, type Lang } from '../src/content/dictionary';
import { before, courses, jobs, stack } from '../src/content/profile';
import { projects } from '../src/content/projects';

const SITE = 'https://zhobbit02.github.io/portfolio/';

const L = {
  pt: {
    title: 'Desenvolvedor Full-Stack e de Automação',
    objective: 'Objetivo',
    objectiveText: 'Estágio em Desenvolvimento de Software ou Automação de Processos (presencial, híbrido ou remoto).',
    summary: 'Resumo profissional',
    summaryText:
      'Estudante de Análise e Desenvolvimento de Sistemas na FIAP, com foco em desenvolvimento full-stack e automação de processos. ' +
      'Experiência prática com React e TypeScript no front-end, Java com Spring Boot e PostgreSQL no back-end e fluxos self-hosted com n8n e Docker. ' +
      'Cofundador de uma empresa de software, responsável por revisão de código, experiência do usuário e identidade visual. ' +
      'Trajetória anterior em atendimento ao cliente, que trouxe comunicação clara e atenção às necessidades do usuário.',
    education: 'Formação acadêmica',
    experience: 'Experiência profissional',
    projects: 'Projetos',
    certs: 'Certificações e cursos',
    skills: 'Competências técnicas',
    other: 'Outras experiências',
    now: 'atual',
    inProgress: 'Em andamento',
  },
  en: {
    title: 'Full-Stack & Automation Developer',
    objective: 'Objective',
    objectiveText: 'Internship in Software Development or Process Automation (on-site, hybrid or remote).',
    summary: 'Professional summary',
    summaryText:
      'Systems Analysis and Development student at FIAP, focused on full-stack development and process automation. ' +
      'Hands-on experience with React and TypeScript on the front end, Java with Spring Boot and PostgreSQL on the back end, and self-hosted workflows with n8n and Docker. ' +
      'Co-founder of a software company, responsible for code review, user experience and visual identity. ' +
      'Background in customer service, which built clear communication and attention to user needs.',
    education: 'Education',
    experience: 'Professional experience',
    projects: 'Projects',
    certs: 'Certifications & courses',
    skills: 'Technical skills',
    other: 'Other experience',
    now: 'present',
    inProgress: 'In progress',
  },
} as const;

/** Formal bullet points per job id; facts mirror profile.ts. */
const jobBullets: Record<string, Record<Lang, string[]>> = {
  true: {
    pt: [
      'Cofundação de empresa de software para Windows, com os produtos True Download (gerenciador de downloads com plano Premium via Mercado Pago) e True Optimizer.',
      'Responsável por revisão de código, auditoria de UX e identidade visual dos produtos.',
    ],
    en: [
      'Co-founded a Windows software company with two products: True Download (download manager with a Premium plan sold through Mercado Pago) and True Optimizer.',
      'Responsible for code review, UX audits and product visual identity.',
    ],
  },
  freelance: {
    pt: ['Desenvolvimento de sites e identidade visual para pequenos negócios, como a barbearia Vitrola Cortes e a confeitaria MamaLu.'],
    en: ['Built websites and visual identities for small businesses, such as the Vitrola Cortes barbershop and the MamaLu bakery.'],
  },
  pudim: {
    pt: ['Gestão de negócio próprio de doces vendido pelo iFood: precificação, cardápio e operação.'],
    en: ['Ran an own dessert business on iFood: pricing, menu and operations.'],
  },
};

/** Formal bullet points per main project id; facts mirror projects.ts. */
const projectBullets: Record<string, Record<Lang, string[]>> = {
  clonemon: {
    pt: ['RPG de captura de monstros para navegador, com API REST em Spring Boot, persistência em PostgreSQL e testes de integração com Testcontainers; front-end em Phaser 4 e TypeScript.'],
    en: ['Browser monster-catching RPG with a Spring Boot REST API, PostgreSQL persistence and Testcontainers integration tests; Phaser 4 and TypeScript front end.'],
  },
  'crm-injetores': {
    pt: ['CRM de vendas de injetores e bombas diesel com funis em Kanban e motor de automação baseado em regras (eventos, condições e criação automática de tarefas).'],
    en: ['Sales CRM for diesel injectors and pumps with Kanban pipelines and a rule-based automation engine (events, conditions and automatic task creation).'],
  },
  promolinks: {
    pt: ['Automação self-hosted que coleta ofertas do Mercado Livre, gera links de afiliado e publica em grupos de WhatsApp segmentados por nicho.'],
    en: ['Self-hosted automation that collects Mercado Livre deals, generates affiliate links and posts them to WhatsApp groups segmented by niche.'],
  },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const span = (start: string, end: string | undefined, now: string) =>
  end ? (end === start ? start : `${start} – ${end}`) : `${start} – ${now}`;

function page(lang: Lang): string {
  const l = L[lang];
  const main = projects.filter((p) => p.tier === 'main');
  const support = projects.filter((p) => p.tier === 'support');
  const [degree, ...certs] = courses;
  const links = [
    `<a href="mailto:${fixed.email}">${fixed.email}</a>`,
    `<a href="${fixed.linkedin}">${bare(fixed.linkedin)}</a>`,
    `<a href="${fixed.github}">${bare(fixed.github)}</a>`,
    `<a href="${SITE}">${bare(SITE)}</a>`,
  ].join('<span class="sep">|</span>');
  const bullets = (items: string[]) => `<ul>${items.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;

  return `<!DOCTYPE html>
<html lang="${lang === 'pt' ? 'pt-BR' : 'en'}">
<head>
<meta charset="utf-8">
<title>${esc(fixed.name)} — ${lang === 'pt' ? 'Currículo' : 'Résumé'}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=block" rel="stylesheet">
<style>
  @page { size: A4; margin: 11mm 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 8.8pt/1.33 Inter, Arial, sans-serif; color: #1f2328; letter-spacing: -0.012em; font-kerning: normal; text-rendering: geometricPrecision; }
  a { color: inherit; text-decoration: none; }
  header { text-align: center; margin-bottom: 5pt; }
  h1 { margin: 0; font-size: 21pt; font-weight: 700; letter-spacing: -0.015em; color: #111; }
  .title { margin: 2pt 0 5pt; font-size: 10.5pt; font-weight: 500; color: #3d4450; }
  .links { font-size: 8.6pt; color: #3d4450; }
  .links a { white-space: nowrap; }
  .sep { margin: 0 6pt; color: #9aa0a8; }
  h2 {
    margin: 8pt 0 3pt; padding-bottom: 2pt; border-bottom: 0.8pt solid #1f2328;
    font-size: 9.6pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.035em; color: #111;
    break-after: avoid;
  }
  p { margin: 0; }
  .item { margin-bottom: 3.5pt; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 12pt; align-items: baseline; }
  .row b { font-weight: 600; color: #111; }
  .org { font-weight: 400; color: #3d4450; }
  .when { font-size: 8.8pt; color: #555c66; white-space: nowrap; }
  ul { margin: 1.5pt 0 0; padding-left: 12pt; }
  li { margin: 0.5pt 0; }
  .tech { font-size: 8.6pt; color: #555c66; margin-top: 1pt; }
  .tech b { font-weight: 600; color: #3d4450; }
  .skills p { margin: 1pt 0; }
  .skills b { font-weight: 600; color: #111; }
  .muted { color: #3d4450; }
  .objective { margin-top: 3pt; }
  .objective b { font-weight: 600; color: #111; }
</style>
</head>
<body>
<header>
  <h1>${esc(fixed.name)}</h1>
  <p class="title">${l.title}</p>
  <p class="links">${links}</p>
</header>

<h2>${l.summary}</h2>
<p>${l.summaryText}</p>
<p class="objective"><b>${l.objective}:</b> ${l.objectiveText}</p>

<h2>${l.education}</h2>
<div class="item">
  <div class="row"><b>${esc(degree.title[lang])} <span class="org">· ${esc(degree.org)}</span></b><span class="when">${span(degree.start, degree.end, l.now)}</span></div>
  <p class="muted">${l.inProgress}. ${lang === 'pt' ? 'Participação no FIAP Challenge 2026 com o projeto LensAI.' : 'Took part in FIAP Challenge 2026 with the LensAI project.'}</p>
</div>

<h2>${l.experience}</h2>
${jobs.map((j) => `<div class="item">
  <div class="row"><b>${esc(j.role[lang])} <span class="org">· ${esc(j.org === 'Clientes' ? (lang === 'pt' ? 'Autônomo' : 'Self-employed') : j.org)}</span></b><span class="when">${span(j.start, j.end, l.now)}</span></div>
  ${bullets(jobBullets[j.id]?.[lang] ?? [j.body[lang]])}
</div>`).join('\n')}

<h2>${l.projects}</h2>
${main.map((p) => `<div class="item">
  <div class="row"><b>${esc(p.name)}</b><a class="when" href="${p.repo}">${esc(bare(p.repo))}</a></div>
  ${bullets(projectBullets[p.id]?.[lang] ?? [p.summary[lang]])}
  <p class="tech"><b>${lang === 'pt' ? 'Tecnologias' : 'Tech'}:</b> ${p.stack.map(esc).join(', ')}</p>
</div>`).join('\n')}
<div class="item">
  <ul>${support.map((p) => `<li><b>${esc(p.name)}</b>: ${esc(p.summary[lang])}</li>`).join('')}</ul>
</div>

<h2>${l.certs}</h2>
${certs.filter((c) => c.id !== 'gh2').map((c) => `<div class="row"><span><b>${esc(c.id === 'gh1' ? c.title[lang].replace(/ · .*$/, lang === 'pt' ? ' (Partes 1 e 2)' : ' (Parts 1 and 2)') : c.title[lang])}</b> <span class="org">· ${esc(c.org)}</span>${c.id === 'nano' ? ` <span class="muted">(${esc(c.note[lang])})</span>` : ''}</span><span class="when">${span(c.start, c.end, l.now)}</span></div>`).join('\n')}

<h2>${l.skills}</h2>
<div class="skills">
${stack.map((g) => `<p><b>${esc(g.title[lang])}:</b> ${g.items.map(esc).join(', ')}</p>`).join('\n')}
</div>

<h2>${l.other}</h2>
<p>${before.map((b) => `<b>${esc(b.role[lang])}</b> <span class="org">· ${esc(b.org)} (${esc(b.years)})</span>`).join('<span class="sep">|</span>')}</p>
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
  if (process.env.CV_HTML_ONLY) { console.log('html', html); continue; }
  const pdf = join(out, `victor-holanda-cv-${lang}.pdf`);
  execFileSync(exe, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=8000',
    `--user-data-dir=${join(work, 'profile')}`, `--print-to-pdf=${pdf}`, pathToFileURL(html).href,
  ], { stdio: 'ignore' });
  console.log('wrote', pdf);
}
