"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function LanguageSelector() {
  const { currentLanguage, setLanguage, languages, t } = useLanguage();

  return (
    <div className="relative inline-flex items-center gap-1.5 bg-gray-800 text-white text-sm border border-gray-700 rounded-lg px-2.5 py-1.5 shadow-sm">
      <Globe className="w-4 h-4 text-amber-400 shrink-0 pointer-events-none" />
      <select
        value={currentLanguage}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label={t("select_language")}
        title={t("select_language")}
        className="bg-transparent text-white text-sm focus:outline-none cursor-pointer pr-1"
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-white text-slate-900">
            {lang.nativeName} ({lang.name})
          </option>
        ))}
      </select>
    </div>
  );
}