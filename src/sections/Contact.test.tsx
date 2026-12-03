import { render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n/LangProvider';
import { Contact } from './Contact';

test('contato: e-mail, LinkedIn, GitHub e Instagram, sem formulário', () => {
  render(<LangProvider initial="pt"><Contact /></LangProvider>);
  expect(screen.getByRole('link', { name: 'victor.holanda13@hotmail.com' })).toHaveAttribute('href', 'mailto:victor.holanda13@hotmail.com');
  expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute('href', 'https://github.com/zHobbit02');
  expect(screen.getByRole('link', { name: /instagram/i })).toHaveAttribute('href', 'https://www.instagram.com/_holandav/');
  expect(screen.getByRole('link', { name: /linkedin/i })).toHaveAttribute('href', 'https://www.linkedin.com/in/victor-holanda-de-oliveira/');
  expect(screen.queryByRole('link', { name: /tiktok/i })).toBeNull();
  expect(screen.queryByRole('form')).toBeNull();
});

test('botão baixa o currículo em PDF no idioma atual', () => {
  render(<LangProvider initial="en"><Contact /></LangProvider>);
  const cv = screen.getByRole('link', { name: /download cv/i });
  expect(cv.getAttribute('href')).toMatch(/cv\/victor-holanda-cv-en\.pdf$/);
  expect(cv).toHaveAttribute('download');
});
