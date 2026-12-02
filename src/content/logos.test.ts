import { logos, monogram } from './logos';
import { stack } from './profile';

test('toda tecnologia tem logo ou monograma', () => {
  for (const g of stack) for (const name of g.items) expect(logos[name]?.path ?? monogram(name)).toBeTruthy();
});

test('monograma usa as iniciais', () => {
  expect(monogram('Evolution API')).toBe('EA');
  expect(monogram('Zustand')).toBe('ZU');
  expect(monogram('Oracle PL/SQL')).toBe('OP');
});
