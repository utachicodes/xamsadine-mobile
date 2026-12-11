import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Language = "en" | "fr" | "ar";

type Loc = { en: string; fr: string; ar?: string };

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (loc: Loc) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    AsyncStorage.getItem("language").then((val) => {
      if (val === "en" || val === "fr" || val === "ar") setLanguageState(val);
    });
  }, []);

  function setLanguage(lang: Language) {
    setLanguageState(lang);
    AsyncStorage.setItem("language", lang);
  }

  function t(loc: Loc): string {
    return (loc as Record<string, string | undefined>)[language] ?? loc.en;
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
