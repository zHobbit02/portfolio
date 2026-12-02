import { useContext } from 'react';
import { LangContext } from './LangProvider';

function useCtx() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('LangProvider missing');
  return ctx;
}

export const useT = () => useCtx().t;
export const useLang = () => {
  const { lang, setLang } = useCtx();
  return { lang, setLang };
};
