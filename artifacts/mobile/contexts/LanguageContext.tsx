import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { I18nManager } from "react-native";

import { LANGUAGES, TranslationKey, createT, isRTL } from "@/lib/i18n";

type LanguageContextType = {
  language: string;
  setLanguage: (code: string) => Promise<void>;
  t: (key: any) => string;
  isRTL: boolean;
  languages: typeof LANGUAGES;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

const STORAGE_KEY = "@sellora_language";

function detectDeviceLanguage(): string {
  const locales = Localization.getLocales?.() ?? [];
  if (locales.length > 0) {
    const tag = locales[0].languageTag ?? "";
    const code = tag.split("-")[0].toLowerCase();
    if (LANGUAGES.find((l) => l.code === code)) return code;
  }
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<string>("en");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored && LANGUAGES.find((l) => l.code === stored)) {
        setLanguageState(stored);
        applyRTL(stored);
      } else {
        const detected = detectDeviceLanguage();
        setLanguageState(detected);
        applyRTL(detected);
      }
    });
  }, []);

  const applyRTL = (lang: string) => {
    const rtl = isRTL(lang);
    if (I18nManager.isRTL !== rtl) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
    }
  };

  const setLanguage = useCallback(async (code: string) => {
    await AsyncStorage.setItem(STORAGE_KEY, code);
    setLanguageState(code);
    applyRTL(code);
  }, []);

  const t = useCallback(createT(language), [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRTL: isRTL(language), languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}

export type { TranslationKey };
