// app/context/LanguageContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useMemo, useCallback, useSyncExternalStore } from "react";
import { LANGUAGES, LanguageOption, translations } from "./translations";
import uiKeywords from "./ui-keywords.json";

const keywordTranslations: Record<string, Record<string, unknown>> = uiKeywords;
const uiTextKeyByEnglish = new Map<string, string>();

for (const [key, value] of Object.entries(keywordTranslations.en || {})) {
  if (key.startsWith("ui_") && typeof value === "string") {
    uiTextKeyByEnglish.set(value, key);
  }
}

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (langCode: string) => void;
  t: (key: string) => string;
  languages: LanguageOption[];
  currentLangInfo: LanguageOption;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const languageListeners = new Set<() => void>();

function subscribeToLanguage(onStoreChange: () => void) {
  languageListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    languageListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function getStoredLanguage() {
  const saved = localStorage.getItem("crm_language");
  return LANGUAGES.some((language) => language.code === saved) ? saved! : "en";
}

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const currentLanguage = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    () => "en"
  );

  useEffect(() => {
    const language = LANGUAGES.find((item) => item.code === currentLanguage) || LANGUAGES[0];
    document.documentElement.lang = language.code;
    document.documentElement.dir = language.dir || "ltr";
  }, [currentLanguage]);

  const handleSetLanguage = (langCode: string) => {
    if (!LANGUAGES.some((language) => language.code === langCode)) {
      throw new Error(`Unsupported language: ${langCode}`);
    }
    localStorage.setItem("crm_language", langCode);
    languageListeners.forEach((listener) => listener());
  };

  const lookupCache = useMemo(() => new Map<string, string>(), [currentLanguage]);

  // Translation helper function with memoized cache for instant O(1) lookups
  const t = useCallback((key: string): string => {
    const cached = lookupCache.get(key);
    if (cached !== undefined) return cached;

    const dictionaryKey = uiTextKeyByEnglish.get(key) || key;
    const localeValue = keywordTranslations[currentLanguage]?.[dictionaryKey];
    const getNestedTranslation = (
      section: string,
      locale = currentLanguage
    ): string | undefined => {
      const localeValues = keywordTranslations[section]?.[locale];
      if (!localeValues || typeof localeValues !== "object") return undefined;
      const value = (localeValues as Record<string, unknown>)[dictionaryKey];
      return typeof value === "string" ? value : undefined;
    };
    const result = (
      translations[currentLanguage]?.[key] ||
      (typeof localeValue === "string" ? localeValue : undefined) ||
      getNestedTranslation("auth") ||
      getNestedTranslation("landing") ||
      getNestedTranslation("dashboard") ||
      keywordTranslations.en?.[dictionaryKey] as string | undefined ||
      getNestedTranslation("auth", "en") ||
      getNestedTranslation("landing", "en") ||
      getNestedTranslation("dashboard", "en") ||
      translations["en"]?.[key] ||
      key
    );

    lookupCache.set(key, result);
    return result;
  }, [currentLanguage, lookupCache]);

  const currentLangInfo =
    LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage: handleSetLanguage,
        t,
        languages: LANGUAGES,
        currentLangInfo,
      }}
    >
      <div dir={currentLangInfo.dir || "ltr"}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
};
//custom language support hook
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguagess must be used within a LanguageProvider");
  }
  return context;
};