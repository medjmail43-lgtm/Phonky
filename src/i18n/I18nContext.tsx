import React, { createContext, useContext, useEffect, useState } from 'react';
import { SupportedLanguage } from '../types/void';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, Translations } from './translations';

const LANG_STORAGE_KEY = 'void_music_language_v1';

interface I18nContextValue {
  language: SupportedLanguage;
  dir: 'rtl' | 'ltr';
  t: Translations;
  setLanguage: (lang: SupportedLanguage) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as SupportedLanguage | null;
    if (saved && saved in TRANSLATIONS) return saved;
    const navLang = (navigator.language || 'ar').slice(0, 2) as SupportedLanguage;
    if (navLang in TRANSLATIONS) return navLang;
  } catch {
    // Ignore storage errors
  }
  return 'ar';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(detectInitialLanguage);

  const langOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    const html = document.documentElement;
    html.lang = langOption.code;
    html.dir = langOption.dir;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language, langOption]);

  return (
    <I18nContext.Provider
      value={{
        language,
        dir: langOption.dir,
        t: TRANSLATIONS[language],
        setLanguage: setLanguageState,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
