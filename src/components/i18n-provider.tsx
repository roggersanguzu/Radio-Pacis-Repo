"use client";
import { createContext, useContext } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
const I18nContext = createContext<{ locale: Locale; dictionary: Dictionary } | null>(null);
export function I18nProvider({ locale, dictionary, children }: { locale: Locale; dictionary: Dictionary; children: React.ReactNode }) { return <I18nContext value={{ locale, dictionary }}>{children}</I18nContext>; }
export function useI18n() { const value = useContext(I18nContext); if (!value) throw new Error("useI18n must be used inside I18nProvider"); return value; }

