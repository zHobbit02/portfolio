import { render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n/LangProvider';
import { Hero } from './Hero';

const view = () => render(<LangProvider initial="pt"><Hero /></LangProvider>);

test('mostra nome, tagline e frase', () => {
  view();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Victor Holanda');
  expect(screen.getByText('Desenvolvedor full-stack e de automação · n8n · React · TypeScript · Java')).toBeInTheDocument();
  expect(screen.getByText('Perpetuamente em construção')).toBeInTheDocument();
});

test('tagline e frase seguem o idioma', () => {
  render(<LangProvider initial="en"><Hero /></LangProvider>);
  expect(screen.getByText('Automation & full-stack developer · n8n · React · TypeScript · Java')).toBeInTheDocument();
  expect(screen.getByText('Perpetually under construction')).toBeInTheDocument();
});

test('sem foto', () => {
  view();
  expect(screen.queryByRole('img', { name: /foto|photo/i })).toBeNull();
});
