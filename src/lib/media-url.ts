export function optimizedCloudinaryUrl(
  publicIdOrUrl: string,
  width = 1200,
  cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_CLOUD_NAME,
) {
  if (!publicIdOrUrl) return "";
  if (
    publicIdOrUrl.includes("res.cloudinary.com") &&
    publicIdOrUrl.includes("/upload/")
  ) {
    return publicIdOrUrl.replace(
      "/upload/",
      `/upload/f_auto,q_auto,c_limit,w_${width}/`,
    );
  }
  if (
    !cloudName ||
    publicIdOrUrl.startsWith("/") ||
    /^https?:\/\//.test(publicIdOrUrl)
  )
    return publicIdOrUrl;
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicIdOrUrl}`;
}

const localPodcastPath = /^\/(?:uploads|media)\/audio\/[a-zA-Z0-9._/-]+$/;

export function isTrustedPodcastAudioUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (localPodcastPath.test(candidate)) return true;
  if (/^\/api\/media\/\d+$/.test(candidate)) return true;
  try {
    const url = new URL(candidate);
    return (
      url.protocol === "https:" &&
      ((url.hostname === "res.cloudinary.com" &&
        /^\/[^/]+\/video\/upload\//.test(url.pathname)) ||
        ((url.hostname === "radiopacis.org" ||
          url.hostname === "www.radiopacis.org") &&
          /^\/wp-content\/uploads\/.+\.(?:mp3|m4a|wav|ogg)$/i.test(
            url.pathname,
          )))
    );
  } catch {
    return false;
  }
}
