import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'ck_language';
let hindiDict = null;
let hindiPromise = null;

function loadHindiDict() {
  if (hindiDict) return Promise.resolve(hindiDict);
  if (!hindiPromise) {
    hindiPromise = import('./hindi.js').then((mod) => {
      hindiDict = mod.default || mod;
      return hindiDict;
    });
  }
  return hindiPromise;
}

export function translate(message, language, dict = hindiDict) {
  return language === 'hi' && dict && typeof message === 'string'
    ? dict[message.toLowerCase()] || message
    : message;
}

const LanguageContext = createContext({ language: 'en', t: (message) => message });

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });
  const [dict, setDict] = useState(() => hindiDict);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // The current language still works when local storage is disabled.
    }
    if (language === 'hi' && !dict) {
      let active = true;
      loadHindiDict().then((loaded) => {
        if (active) setDict(loaded);
      });
      return () => { active = false; };
    }
  }, [language, dict]);

  const t = useCallback((message) => translate(message, language, dict), [language, dict]);
  const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);

  return createElement(LanguageContext.Provider, { value }, children);
}

export const useLanguage = () => useContext(LanguageContext);
