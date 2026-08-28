"use client";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { translatePhrase } from "@/i18n/phrases";

export function PageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  const { locale, dictionary } = useI18n();
  return (
    <section className="page-hero">
      <div className="page-hero-orbit" />
      <div className="container">
        <div className="breadcrumbs">
          <Link href={`/${locale}`}>{dictionary.nav.home}</Link>
          <span>/</span>
          <span>{translatePhrase(locale, eyebrow)}</span>
        </div>
        <span className="eyebrow light">
          {translatePhrase(locale, eyebrow)}
        </span>
        <h1>{translatePhrase(locale, title)}</h1>
        <p>{translatePhrase(locale, description)}</p>
      </div>
    </section>
  );
}
