export function optimizedCloudinaryUrl(publicIdOrUrl: string, width = 1200, cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME) {
  if (!publicIdOrUrl) return "";
  if (publicIdOrUrl.includes("res.cloudinary.com") && publicIdOrUrl.includes("/upload/")) {
    return publicIdOrUrl.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  if (!cloudName || publicIdOrUrl.startsWith("/") || /^https?:\/\//.test(publicIdOrUrl)) return publicIdOrUrl;
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicIdOrUrl}`;
}
