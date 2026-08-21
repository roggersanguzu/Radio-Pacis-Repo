import { v2 as cloudinary } from "cloudinary";
import { unstable_cache } from "next/cache";
import { optimizedCloudinaryUrl } from "@/lib/media-url";

export function configureCloudinary() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret)
    throw new Error("Cloudinary is not configured in .env.");
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  return cloudinary;
}

export type CloudinaryAsset = {
  publicId: string;
  url: string;
  width: number;
  height: number;
  format: string;
  alt: string;
};

export const cloudinaryFolders = {
  stationLogos: "radio-pacis/station-logos",
  presenters: "radio-pacis/presenter-avatars",
  studioBanners: "radio-pacis/studio-banners",
  news: "radio-pacis/news-thumbnails",
} as const;

export function cloudinaryImageUrl(publicIdOrUrl: string, width = 1200) {
  return optimizedCloudinaryUrl(publicIdOrUrl, width);
}

async function fetchFolder(
  folder: string,
  limit: number,
): Promise<CloudinaryAsset[]> {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  )
    return [];
  const result = (await configureCloudinary()
    .search.expression(`resource_type:image AND folder=${folder}`)
    .sort_by("created_at", "desc")
    .max_results(Math.min(100, Math.max(1, limit)))
    .execute()) as {
    resources?: Array<{
      public_id: string;
      secure_url: string;
      width: number;
      height: number;
      format: string;
      context?: { custom?: { alt?: string; caption?: string } };
    }>;
  };
  return (result.resources || []).map((asset) => ({
    publicId: asset.public_id,
    url: cloudinaryImageUrl(asset.secure_url),
    width: asset.width,
    height: asset.height,
    format: asset.format,
    alt: asset.context?.custom?.alt || asset.context?.custom?.caption || "",
  }));
}

export const getCloudinaryFolderAssets = unstable_cache(
  fetchFolder,
  ["cloudinary-folder-assets-v1"],
  { revalidate: 300, tags: ["cloudinary-assets"] },
);

export async function getCloudinaryAssetMap(folder: string) {
  const assets = await getCloudinaryFolderAssets(folder, 100);
  return new Map(
    assets.map((asset) => [
      asset.publicId.split("/").pop()?.toLowerCase() || asset.publicId,
      asset,
    ]),
  );
}
