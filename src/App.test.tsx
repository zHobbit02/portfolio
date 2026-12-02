import { render, screen } from '@testing-library/react';
import App from './App';
import { LangProvider } from './i18n/LangProvider';

vi.mock('./sections/Backdrop', () => ({ Backdrop: () => null }));

test('renderiza o main e as seções', () => {
  render(<LangProvider initial="pt"><App /></LangProvider>);
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Projetos' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Vamos conversar' })).toBeInTheDocument();
});
