import { createContext, createElement, useContext, useEffect, useState } from 'react';
import hindi from './hindi.js';

const STORAGE_KEY = 'ck_language';

export function translate(message, language) {
  return language === 'hi' && typeof message === 'string' ? hindi[message.toLowerCase()] || message : message;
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

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // The current language still works when local storage is disabled.
    }
  }, [language]);

  return createElement(LanguageContext.Provider, {
    value: { language, setLanguage, t: (message) => translate(message, language) },
  }, children);
}

export const useLanguage = () => useContext(LanguageContext);
