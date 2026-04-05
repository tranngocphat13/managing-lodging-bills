'use client'

import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations, Language } from '@/locales/dictionaries';

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  lang: typeof translations['vi'];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('vi');

  // Loading persisted language
  useEffect(() => {
    const saved = localStorage.getItem('language') as Language;
    if (saved && (saved === 'vi' || saved === 'en')) {
      setLanguage(saved);
    }
  }, []);

  const toggleLanguage = () => {
    const newLang = language === 'vi' ? 'en' : 'vi';
    setLanguage(newLang);
    localStorage.setItem('language', newLang);
    document.documentElement.setAttribute('lang', newLang);
  };

  const contextValue = {
    language,
    toggleLanguage,
    lang: translations[language],
  };

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
