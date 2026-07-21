import type { Metadata } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { ContentFrame } from "@/components/content-frame";
import { getLiveStations, getSiteSettings } from "@/lib/content";
import { defaultDescription, siteName, siteUrl } from "@/lib/seo";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Radio Pacis Uganda",
  title: {
    default: "Radio Pacis | Peace of Christ for All",
    template: "%s | Radio Pacis",
  },
  description: defaultDescription,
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
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, stations] = await Promise.all([getSiteSettings(), getLiveStations()]);
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferenceScript }} />
      </head>
      <body style={{ "--red": settings.primaryColor, "--gold": settings.accentColor } as React.CSSProperties}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteChrome settings={settings} stations={stations} position="header" />
        <ContentFrame>{children}</ContentFrame>
        <SiteChrome settings={settings} stations={stations} position="footer" whatsappNumber={settings.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "256777582951"} />
      </body>
    </html>
  );
}
