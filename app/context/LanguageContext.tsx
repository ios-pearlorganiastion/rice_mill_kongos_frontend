// app/context/LanguageContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useCallback, useSyncExternalStore } from "react";
import { LANGUAGES, LanguageOption, translations } from "./translations";
import uiKeywords from "./ui-keywords.json";

const keywordTranslations: Record<string, Record<string, unknown>> = uiKeywords;
const uiTextKeyByEnglish = new Map<string, string>();
const translationCacheByLang = new Map<string, Map<string, string>>();

for (const [key, value] of Object.entries(keywordTranslations.en || {})) {
  if (key.startsWith("ui_") && typeof value === "string") {
    uiTextKeyByEnglish.set(value, key);
  }
}

function getNestedTranslation(section: string, locale: string, dictionaryKey: string): string | undefined {
  const localeValues = keywordTranslations[section]?.[locale];
  if (!localeValues || typeof localeValues !== "object") return undefined;
  const value = (localeValues as Record<string, unknown>)[dictionaryKey];
  return typeof value === "string" ? value : undefined;
}

function resolveTranslation(lang: string, key: string): string {
  let langCache = translationCacheByLang.get(lang);
  if (!langCache) {
    langCache = new Map<string, string>();
    translationCacheByLang.set(lang, langCache);
  }
  const cached = langCache.get(key);
  if (cached !== undefined) return cached;

  const dictionaryKey = uiTextKeyByEnglish.get(key) || key;
  const localeValue = keywordTranslations[lang]?.[dictionaryKey];
  const result =
    translations[lang]?.[key] ||
    (typeof localeValue === "string" ? localeValue : undefined) ||
    getNestedTranslation("auth", lang, dictionaryKey) ||
    getNestedTranslation("landing", lang, dictionaryKey) ||
    getNestedTranslation("dashboard", lang, dictionaryKey) ||
    (keywordTranslations.en?.[dictionaryKey] as string | undefined) ||
    getNestedTranslation("auth", "en", dictionaryKey) ||
    getNestedTranslation("landing", "en", dictionaryKey) ||
    getNestedTranslation("dashboard", "en", dictionaryKey) ||
    translations["en"]?.[key] ||
    key;

  langCache.set(key, result);
  return result;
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

  // Translation helper function with memoized cache for instant O(1) lookups
  const t = useCallback((key: string): string => resolveTranslation(currentLanguage, key), [currentLanguage]);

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