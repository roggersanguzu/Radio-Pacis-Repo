import type { Metadata } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { ContentFrame } from "@/components/content-frame";
import { getLiveStations, getSiteSettings } from "@/lib/content";
import { defaultDescription, siteName, siteUrl } from "@/lib/seo";
import { GlobalAudioPlayer } from "@/components/player/GlobalAudioPlayer";
import { JsonLd } from "@/components/json-ld";
import { I18nProvider } from "@/components/i18n-provider";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/i18n/config";
import { headers } from "next/headers";
import { AutomaticTranslator } from "@/components/automatic-translator";
import Script from "next/script";
import "../globals.css";

export const dynamic = "force-dynamic";

const baseMetadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Radio Pacis Uganda",
  title: {
    default: "Radio Pacis | Peace of Christ for All",
    template: "%s | Radio Pacis",
  },
  description: defaultDescription,
  alternates: { canonical: `${siteUrl}/en`, languages: { en: `${siteUrl}/en`, sw: `${siteUrl}/sw`, ar: `${siteUrl}/ar`, fr: `${siteUrl}/fr`, "x-default": `${siteUrl}/en` } },
  authors: [{ name: "Radio Pacis Newsroom", url: siteUrl }],
  creator: "Radio Pacis",
  publisher: "Radio Pacis",
  category: "News and Radio",
  referrer: "origin-when-cross-origin",
  formatDetection: { email: false, address: false, telephone: false },
  keywords: [
    "Radio Pacis",
    "Radio Pacis Uganda",
    "Radio Pacis live",
    "Arua radio",
    "Nebbi radio",
    "Gulu radio",
    "Moyo radio",
    "Uganda radio",
    "West Nile news",
    "Northern Uganda news",
    "Catholic radio",
    "90.9 FM",
    "94.5 FM",
    "101.4 FM",
    "104.8 FM",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/brand/radio-pacis-app-icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/brand/radio-pacis-app-icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/brand/radio-pacis-apple-touch.png", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  openGraph: {
    title: "Radio Pacis: Peace of Christ for All",
    description: defaultDescription,
    type: "website",
    locale: "en_UG",
    siteName,
    audio: [{ url: "https://radiopacisuganda.radioca.st/stream", type: "audio/mpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@radiopacisnews",
    creator: "@radiopacisnews",
    title: "Radio Pacis: Peace of Christ for All",
    description: defaultDescription,
  },
  other: {
    "geo.region": "UG-N",
    "geo.placename": "Arua, Uganda",
    "content-language": "en-UG",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: requestedLocale } = await params;
  if (!isLocale(requestedLocale)) return baseMetadata;
  const dictionary = await getDictionary(requestedLocale);
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-radio-pacis-pathname") || `/${requestedLocale}`;
  const pathWithoutLocale = pathname.replace(/^\/(?:en|sw|ar|fr)(?=\/|$)/, "") || "";
  const localizedUrl = (locale: string) => `${siteUrl}/${locale}${pathWithoutLocale}`;
  return {
    ...baseMetadata,
    title: { default: `Radio Pacis | ${dictionary.tagline}`, template: "%s | Radio Pacis" },
    alternates: { canonical: localizedUrl(requestedLocale), languages: { en: localizedUrl("en"), sw: localizedUrl("sw"), ar: localizedUrl("ar"), fr: localizedUrl("fr"), "x-default": localizedUrl("en") } },
    openGraph: { ...baseMetadata.openGraph, locale: requestedLocale === "en" ? "en_UG" : requestedLocale, alternateLocale: ["en_UG", "sw", "ar", "fr"].filter(value => !value.startsWith(requestedLocale)), title: `Radio Pacis: ${dictionary.tagline}` },
    twitter: { ...baseMetadata.twitter, title: `Radio Pacis: ${dictionary.tagline}` },
  };
}

const preferenceScript = `
  (() => {
    try {
      const saved = localStorage.getItem('radio-pacis-theme');
      const preferred = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      const root = document.documentElement;
      root.dataset.theme = saved || preferred;
      const accessibility = JSON.parse(localStorage.getItem('radio-pacis-accessibility') || '{}');
      root.setAttribute('data-a11y-text', accessibility.text || 'default');
      ['contrast', 'font', 'links', 'motion', 'spacing', 'focus'].forEach((key) => {
        if (accessibility[key]) root.setAttribute('data-a11y-' + key, 'true');
      });
    } catch (_) {}
  })();
`;

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#b5182b",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale: requestedLocale } = await params;
  // Locale validation and redirects happen in proxy.ts. Avoid calling notFound()
  // from a root layout: Next cannot render a root HTTP-access fallback across
  // this app's multiple root layouts (public, admin, and studio).
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  const dictionary = await getDictionary(locale);
  const [settings, stations] = await Promise.all([getSiteSettings(), getLiveStations()]);
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning data-scroll-behavior="smooth">
      <body style={{ "--red": settings.primaryColor, "--gold": settings.accentColor } as React.CSSProperties}>
        <Script id="radio-pacis-preferences" strategy="beforeInteractive">{preferenceScript}</Script>
        <I18nProvider locale={locale} dictionary={dictionary}>
        <AutomaticTranslator />
        <JsonLd id="radio-pacis-organization" data={{ "@context": "https://schema.org", "@graph": [{ "@type": ["RadioStation", "Organization"], "@id": `${siteUrl}/#organization`, name: "Radio Pacis", url: siteUrl, logo: `${siteUrl}/brand/radio-pacis-app-icon-512.png`, areaServed: ["West Nile", "Northern Uganda"] }, ...stations.map(station => ({ "@type": "BroadcastService", "@id": `${siteUrl}/#${station.location.toLowerCase()}-service`, name: `Radio Pacis ${station.location} ${station.frequency}`, broadcaster: { "@id": `${siteUrl}/#organization` }, broadcastDisplayName: station.frequency, areaServed: station.location, broadcastAffiliateOf: { "@id": `${siteUrl}/#organization` } }))] }} />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteChrome settings={settings} stations={stations} position="header" />
        <ContentFrame>{children}</ContentFrame>
        <SiteChrome settings={settings} stations={stations} position="footer" whatsappNumber={settings.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "256777582951"} />
        <GlobalAudioPlayer initialStations={stations} />
        </I18nProvider>
      </body>
    </html>
  );
}
