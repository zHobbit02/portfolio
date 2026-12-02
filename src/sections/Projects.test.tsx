import { render, screen, within } from '@testing-library/react';
import { LangProvider } from '../i18n/LangProvider';
import { Projects } from './Projects';

const view = () => render(<LangProvider initial="pt"><Projects /></LangProvider>);

test('principais em ordem com link do repo', () => {
  view();
  const cards = screen.getAllByRole('article');
  expect(cards.slice(0, 3).map((c) => within(c).getByRole('heading', { level: 3 }).textContent)).toEqual(['CLONEMON', 'crm-injetores', 'promolinks']);
  expect(within(cards[0]).getByRole('link', { name: /código no github/i })).toHaveAttribute('href', 'https://github.com/zHobbit02/CLONEMON_PROJETO_N1_POO');
});

test('principais têm diagrama', () => {
  view();
  for (const c of screen.getAllByRole('article').slice(0, 3)) expect(within(c).getByRole('img', { name: /arquitetura/i })).toBeInTheDocument();
});

test('apoio aparece depois dos principais, sem diagrama', () => {
  view();
  const cards = screen.getAllByRole('article');
  expect(cards).toHaveLength(6);
  for (const c of cards.slice(3)) expect(within(c).queryByRole('img')).toBeNull();
});
