import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dictionary, type Key, type Lang } from '../content/dictionary';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string };

export const LangContext = createContext<Ctx | null>(null);

// Storage can be missing or throw (private mode, blocked cookies): language still has to switch.
const store = {
  get: (k: string) => { try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; } },
  set: (k: string, v: string) => { try { globalThis.localStorage?.setItem(k, v); } catch { /* ignore */ } },
};

function initialLang(): Lang {
  const saved = store.get('lang');
  if (saved === 'pt' || saved === 'en') return saved;
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export function LangProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial ?? initialLang);

  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    const y = window.scrollY;
    setLangState(l);
    store.set('lang', l);
    // keep the reader where they were after the text reflows
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, []);

  const t = useCallback((k: Key) => dictionary[lang][k] ?? dictionary.pt[k] ?? '', [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
