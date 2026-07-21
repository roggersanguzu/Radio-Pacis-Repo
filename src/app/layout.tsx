import type { Metadata } from "next";
import { SiteChrome } from "@/components/site-chrome";
import { ContentFrame } from "@/components/content-frame";
import { getLiveStations, getSiteSettings } from "@/lib/content";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.radiopacis.org"),
  title: {
    default: "Radio Pacis | Peace of Christ for All",
    template: "%s | Radio Pacis",
  },
  description:
    "Radio Pacis is the leading community radio network serving Arua, West Nile and Northern Uganda with news, faith, education and entertainment.",
  keywords: [
    "Radio Pacis",
    "Arua radio",
    "Uganda radio",
    "West Nile news",
    "Catholic radio",
    "90.9 FM",
  ],
  openGraph: {
    title: "Radio Pacis — Peace of Christ for All",
    description:
      "Community radio for Arua, West Nile and Northern Uganda.",
    type: "website",
    locale: "en_UG",
    images: [
      "/brand/radio-pacis-3d.webp",
    ],
  },
};

const themeScript = `
  (() => {
    try {
      const saved = localStorage.getItem('radio-pacis-theme');
      const preferred = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.dataset.theme = saved || preferred;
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
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body style={{ "--red": settings.primaryColor, "--gold": settings.accentColor } as React.CSSProperties}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteChrome settings={settings} stations={stations} position="header" />
        <ContentFrame>{children}</ContentFrame>
        <SiteChrome settings={settings} stations={stations} position="footer" whatsappNumber={settings.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "256393273491"} />
      </body>
    </html>
  );
}
