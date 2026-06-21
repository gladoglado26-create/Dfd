import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { I18nManager, NativeModules, Platform } from "react-native";

import { LANGUAGES, TranslationKey, createT, isRTL } from "@/lib/i18n";

type LanguageContextType = {
  language: string;
  setLanguage: (code: string) => Promise<void>;
  t: (key: TranslationKey) => string;
  isRTL: boolean;
  languages: typeof LANGUAGES;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

const STORAGE_KEY = "@sellora_language";

function detectDeviceLanguage(): string {
  try {
    let locale = "en";
    if (Platform.OS === "ios") {
      const settings = NativeModules.SettingsManager?.settings;
      locale = settings?.AppleLocale ?? settings?.AppleLanguages?.[0] ?? "en";
    } else if (Platform.OS === "android") {
      locale = NativeModules.I18nManager?.localeIdentifier ?? "en";
    }
    const code = locale.split(/[-_]/)[0].toLowerCase();
    if (LANGUAGES.find((l) => l.code === code)) return code;
  } catch {
    // ignore
  }
  return "en";
}

function applyRTL(lang: string) {
  const rtl = isRTL(lang);
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  }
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

  const setLanguage = useCallback(async (code: string) => {
    await AsyncStorage.setItem(STORAGE_KEY, code);
    setLanguageState(code);
    applyRTL(code);
  }, []);

  const t = useCallback((key: TranslationKey) => createT(language)(key), [language]);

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
