import { act, render, screen } from '@testing-library/react';
import { dictionary } from '../content/dictionary';
import { LangProvider } from './LangProvider';
import { useLang, useT } from './useT';

function Probe() {
  const t = useT();
  const { setLang } = useLang();
  return (
    <>
      <p>{t('projects.title')}</p>
      <p data-testid="fallback">{t('hero.kicker')}</p>
      <button onClick={() => setLang('en')}>en</button>
    </>
  );
}

test('EN sem chave cai no PT, nunca na chave crua', () => {
  const saved = dictionary.en['hero.kicker'];
  delete dictionary.en['hero.kicker'];
  render(<LangProvider initial="en"><Probe /></LangProvider>);
  expect(screen.getByTestId('fallback')).toHaveTextContent('Portfólio');
  dictionary.en['hero.kicker'] = saved;
});

test('setLang troca texto e atualiza html lang', () => {
  render(<LangProvider initial="pt"><Probe /></LangProvider>);
  expect(screen.getByText('Projetos')).toBeInTheDocument();
  act(() => screen.getByText('en').click());
  expect(screen.getByText('Projects')).toBeInTheDocument();
  expect(document.documentElement.lang).toBe('en');
});

test('troca de idioma não muda a rolagem', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  Object.defineProperty(window, 'scrollY', { value: 500, configurable: true });
  render(<LangProvider initial="pt"><Probe /></LangProvider>);
  act(() => screen.getByText('en').click());
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  expect(scrollTo).toHaveBeenCalledWith(0, 500);
  scrollTo.mockRestore();
});
