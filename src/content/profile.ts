import type { Lang } from './dictionary';

type T = Record<Lang, string>;

export type Service = { id: string; title: T; body: T; tools: string[] };
export type Job = { id: string; role: T; org: string; start: string; end?: string; body: T };
export type Course = { id: string; title: T; org: string; start: string; end?: string; note: T };
export type StackGroup = { id: string; title: T; items: string[] };

export const services: Service[] = [
  {
    id: 'automation',
    title: { pt: 'Automação', en: 'Automation' },
    body: {
      pt: 'Fluxos que trabalham sozinhos: coleta de dados, integrações entre sistemas e mensagens disparadas na hora certa, rodando em servidor próprio.',
      en: 'Flows that run on their own: data collection, system integrations and messages sent at the right time, on self-hosted servers.',
    },
    tools: ['n8n', 'Evolution API', 'Docker', 'PostgreSQL', 'Webhooks'],
  },
  {
    id: 'fullstack',
    title: { pt: 'Desenvolvimento full-stack', en: 'Full-stack development' },
    body: {
      pt: 'Do banco à tela: APIs em Java/Spring Boot, interfaces em React com TypeScript e regras de negócio testadas.',
      en: 'From database to screen: Java/Spring Boot APIs, React + TypeScript interfaces and tested business rules.',
    },
    tools: ['React', 'TypeScript', 'Java', 'Spring Boot', 'Vite', 'Zustand'],
  },
  {
    id: 'product',
    title: { pt: 'Produto & identidade', en: 'Product & identity' },
    body: {
      pt: 'Sites e identidades visuais para negócios reais, auditoria de UX e revisão de código até zerar os problemas.',
      en: 'Websites and visual identities for real businesses, UX audits and code reviews until nothing is left to fix.',
    },
    tools: ['Figma', 'Tailwind', 'Three.js', 'Blender'],
  },
];

export const jobs: Job[] = [
  {
    id: 'true',
    role: { pt: 'Cofundador', en: 'Co-founder' },
    org: 'True Ltda',
    start: '2026',
    body: {
      pt: 'Empresa de apps para Windows com um sócio: True Download (gerenciador de downloads com Premium vendido via Mercado Pago) e True Optimizer. Cuido de revisão de código, auditoria de UX e identidade visual.',
      en: 'A Windows app company with a partner: True Download (a download manager with Premium sold through Mercado Pago) and True Optimizer. I handle code review, UX audits and visual identity.',
    },
  },
  {
    id: 'freelance',
    role: { pt: 'Desenvolvedor freelancer', en: 'Freelance developer' },
    org: 'Clientes',
    start: '2026',
    body: {
      pt: 'Sites e identidade visual para pequenos negócios, como a barbearia Vitrola Cortes e a confeitaria MamaLu.',
      en: 'Websites and visual identities for small businesses, such as the Vitrola Cortes barbershop and the MamaLu bakery.',
    },
  },
  {
    id: 'pudim',
    role: { pt: 'Fundador', en: 'Founder' },
    org: 'Pudim no copo',
    start: '2026',
    body: {
      pt: 'Negócio próprio de doces vendido pelo iFood: preço, cardápio e operação.',
      en: 'My own dessert business on iFood: pricing, menu and operations.',
    },
  },
];

/** Jobs outside tech, shown as one compact block. */
export const before: { role: T; org: string; years: string }[] = [
  { role: { pt: 'Atendente', en: 'Deli attendant' }, org: 'Oba Hortifruti', years: '2026' },
  { role: { pt: 'Recepcionista', en: 'Receptionist' }, org: 'Amalfi Medicina Estética', years: '2026' },
  { role: { pt: 'Garçom', en: 'Waiter' }, org: 'Outback Steakhouse', years: '2022' },
  { role: { pt: 'Auxiliar de produção', en: 'Production assistant' }, org: 'D2 Produções', years: '2020 – 2021' },
];

export const courses: Course[] = [
  {
    id: 'fiap',
    title: { pt: 'Tecnólogo em Análise e Desenvolvimento de Sistemas', en: 'Associate degree in Systems Analysis and Development' },
    org: 'FIAP',
    start: '2026',
    note: { pt: 'Em andamento · FIAP Challenge 2026 com o LensAI', en: 'In progress · FIAP Challenge 2026 with LensAI' },
  },
  {
    id: 'gh1',
    title: { pt: 'GitHub Foundations · Parte 1 de 2', en: 'GitHub Foundations · Part 1 of 2' },
    org: 'Microsoft Learn',
    start: '2026',
    end: '2026',
    note: { pt: 'Trilha oficial: Git, repositórios e colaboração no GitHub', en: 'Official path: Git, repositories and collaboration on GitHub' },
  },
  {
    id: 'gh2',
    title: { pt: 'GitHub Foundations · Parte 2 de 2', en: 'GitHub Foundations · Part 2 of 2' },
    org: 'Microsoft Learn',
    start: '2026',
    end: '2026',
    note: { pt: 'Trilha oficial: continuação da certificação GitHub Foundations', en: 'Official path: second half of the GitHub Foundations certification' },
  },
  {
    id: 'nano',
    title: { pt: 'Nano Courses', en: 'Nano Courses' },
    org: 'FIAP',
    start: '2026',
    end: '2026',
    note: {
      pt: 'Gestão de Projetos · Banco de Dados Oracle com PL/SQL · Gestão de Infraestrutura de TI',
      en: 'Project Management · Oracle Database with PL/SQL · IT Infrastructure Management',
    },
  },
];

export const stack: StackGroup[] = [
  { id: 'langs', title: { pt: 'Linguagens', en: 'Languages' }, items: ['TypeScript', 'JavaScript', 'Java', 'Python', 'C', 'SQL', 'HTML', 'CSS'] },
  { id: 'front', title: { pt: 'Front-end', en: 'Front-end' }, items: ['React', 'Vite', 'Tailwind', 'Zustand', 'Three.js', 'Phaser'] },
  { id: 'back', title: { pt: 'Back-end & dados', en: 'Back-end & data' }, items: ['Spring Boot', 'PostgreSQL', 'Oracle PL/SQL', 'Supabase', 'Testcontainers'] },
  { id: 'auto', title: { pt: 'Automação & infra', en: 'Automation & infra' }, items: ['n8n', 'Evolution API', 'Docker', 'Git', 'GitHub Actions'] },
];
