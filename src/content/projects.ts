import type { Lang } from './dictionary';

export type DiagramNode = { id: string; label: string; to?: string[] };

export type Project = {
  id: string;
  name: string;
  repo: string;
  stack: string[];
  summary: Record<Lang, string>;
  tier: 'main' | 'support';
  diagram?: DiagramNode[];
};

const gh = (repo: string) => `https://github.com/zHobbit02/${repo}`;

export const projects: Project[] = [
  {
    id: 'clonemon',
    name: 'CLONEMON',
    repo: gh('CLONEMON_PROJETO_N1_POO'),
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'TypeScript', 'Phaser 4', 'Testcontainers'],
    summary: {
      pt: 'RPG de captura de monstros no navegador. API em Spring Boot com PostgreSQL e front em Phaser 4: o mapa fica em pixel art e as batalhas usam arte em alta resolução.',
      en: 'Monster-catching RPG in the browser. Spring Boot API with PostgreSQL and a Phaser 4 front end: the map stays pixel art while battles use high-resolution art.',
    },
    tier: 'main',
    diagram: [
      { id: 'phaser', label: 'Phaser 4 (TS)', to: ['api'] },
      { id: 'api', label: 'Spring Boot API', to: ['db'] },
      { id: 'db', label: 'PostgreSQL' },
    ],
  },
  {
    id: 'crm-injetores',
    name: 'crm-injetores',
    repo: gh('crm-injetores'),
    stack: ['React', 'TypeScript', 'Vite', 'Zustand', 'dnd-kit', 'Tailwind'],
    summary: {
      pt: 'CRM local de vendas de injetores e bombas diesel, com funis em Kanban e um motor de automação por regras: eventos, condições e tarefas criadas sozinhas.',
      en: 'Local-first sales CRM for diesel injectors and pumps, with Kanban pipelines and a rule-based automation engine: events, conditions and self-created tasks.',
    },
    tier: 'main',
    diagram: [
      { id: 'ui', label: 'React UI', to: ['store'] },
      { id: 'store', label: 'Zustand store', to: ['engine'] },
      { id: 'engine', label: 'Motor de automação' },
    ],
  },
  {
    id: 'promolinks',
    name: 'promolinks',
    repo: gh('promolinks-ofertas-whatsapp'),
    stack: ['n8n', 'Docker', 'PostgreSQL', 'Evolution API'],
    summary: {
      pt: 'Automação self-hosted que encontra ofertas no Mercado Livre, gera links de afiliado e posta em grupos de WhatsApp separados por nicho.',
      en: 'Self-hosted automation that finds Mercado Livre deals, builds affiliate links and posts them to WhatsApp groups split by niche.',
    },
    tier: 'main',
    diagram: [
      { id: 'ml', label: 'Mercado Livre', to: ['n8n'] },
      { id: 'n8n', label: 'n8n', to: ['pg'] },
      { id: 'pg', label: 'PostgreSQL', to: ['evo'] },
      { id: 'evo', label: 'Evolution API', to: ['wa'] },
      { id: 'wa', label: 'WhatsApp' },
    ],
  },
  {
    id: 'lensai',
    name: 'LensAI',
    repo: gh('challenge-jovi-lensai'),
    stack: ['JavaScript', 'Tailwind'],
    summary: {
      pt: 'Protótipo de assistente de câmera com IA para smartphones JOVI. FIAP Challenge 2026.',
      en: 'AI camera assistant prototype for JOVI smartphones. FIAP Challenge 2026.',
    },
    tier: 'support',
  },
  {
    id: 'farmer-was-replaced',
    name: 'The Farmer Was Replaced',
    repo: gh('The-Farmer-Was-Replaced'),
    stack: ['Python'],
    summary: {
      pt: 'Fazenda automatizada com drones em Python: paralelismo, labirintos com BFS e ciclos hamiltonianos.',
      en: 'A farm automated with Python drones: parallelism, BFS maze solving and Hamiltonian cycles.',
    },
    tier: 'support',
  },
  {
    id: 'bolso-fintech',
    name: 'BOLSO Fintech',
    repo: gh('BOLSO-Fintech'),
    stack: ['HTML', 'CSS', 'Tailwind'],
    summary: {
      pt: 'Dashboard de fintech responsivo, feito em HTML, CSS e Tailwind.',
      en: 'Responsive fintech dashboard built with HTML, CSS and Tailwind.',
    },
    tier: 'support',
  },
];
