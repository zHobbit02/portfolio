import { render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n/LangProvider';

const mocks = vi.hoisted(() => ({ webgl: false }));
vi.mock('../three/hasWebGL', () => ({ hasWebGL: () => mocks.webgl }));
vi.mock('../three/useReducedMotion', () => ({ useReducedMotion: () => false }));

import { Gervas } from './Gervas';

test('apresenta o Gervas e o Gervas Face', () => {
  render(<LangProvider initial="pt"><Gervas /></LangProvider>);
  expect(screen.getByRole('heading', { level: 2, name: 'Gervas' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Gervas Face' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Gervas, o agente' })).toBeInTheDocument();
});

test('sem WebGL mostra a imagem da cabeça', () => {
  render(<LangProvider initial="pt"><Gervas /></LangProvider>);
  expect(screen.getByRole('img', { name: /gervas face/i }).getAttribute('src')).toMatch(/gervas-fallback\.webp$/);
});
