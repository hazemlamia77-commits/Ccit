'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ar, dictionaries, en, type Dict, type Lang } from './dictionaries';

type Path = string;

function resolve(obj: unknown, path: Path): string | undefined {
  let cur: unknown = obj;
  for (const part of path.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

type Ctx = {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  t: (path: Path, vars?: Record<string, string | number>) => string;
  pick: <T>(arValue: T, enValue: T) => T;
};

const I18nContext = createContext<Ctx | null>(null);
const COOKIE = 'ccit_lang';

export function applyDocLang(lang: Lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function I18nProvider({
  children,
  initialLang,
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang ?? 'ar');

  useEffect(() => {
    // sync from cookie/localStorage after hydration
    try {
      const stored = localStorage.getItem('ccit_lang') as Lang | null;
      if (stored && stored !== lang && (stored === 'ar' || stored === 'en')) {
        setLangState(stored);
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyDocLang(lang);
    document.cookie = `${COOKIE}=${lang};path=/;max-age=31536000;samesite=lax`;
    try {
      localStorage.setItem('ccit_lang', lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);

  const t = useCallback(
    (path: Path, vars?: Record<string, string | number>) => {
      let text = resolve(dictionaries[lang], path) ?? resolve(ar, path) ?? path;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
      }
      return text;
    },
    [lang]
  );

  const pick = useCallback(
    <T,>(arValue: T, enValue: T): T => (lang === 'ar' ? arValue : enValue),
    [lang]
  );

  const value = useMemo<Ctx>(
    () => ({ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', setLang, t, pick }),
    [lang, setLang, t, pick]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

/** Convenience: typed dictionary access for the current language. */
export function useDict(): Dict {
  const { lang } = useI18n();
  return lang === 'ar' ? ar : en;
}

/* ------------------------- server-side helpers ------------------------- */

/** Read language cookie in server components / route handlers. */
export function langFromCookie(cookieHeader: string | undefined | null): Lang {
  if (!cookieHeader) return 'ar';
  const m = cookieHeader.match(/(?:^|;\s*)ccit_lang=(ar|en)/);
  return m?.[1] === 'en' ? 'en' : 'ar';
}

export { ar, en };
export type { Dict, Lang };
