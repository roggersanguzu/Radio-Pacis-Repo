import type { Metadata } from "next";

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiopacis.org"
).replace(/\/$/, "");
export const siteName = "Radio Pacis";
export const defaultDescription =
  "Listen live and follow trusted news, faith, education, culture and entertainment from Radio Pacis across Arua, Nebbi, Gulu, Moyo, West Nile and Northern Uganda.";
export const defaultSocialImage = "/media/home/pacis-studio-wide.jpg";

export function absoluteUrl(path = "/") {
  return new URL(path, `${siteUrl}/`).toString();
}

export function pageMetadata({
  title,
  description,
  path,
  keywords = [],
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName,
      locale: "en_UG",
      images: [
        {
          url: defaultSocialImage,
          width: 1600,
          height: 1067,
          alt: "Radio Pacis broadcast studio",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [defaultSocialImage],
    },
  };
}
