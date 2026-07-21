import { connectDatabase } from "./mongodb";
import { Content } from "@/models/Content";
import { Inquiry } from "@/models/Inquiry";
import { MediaAsset } from "@/models/MediaAsset";
import { RadioStation } from "@/models/RadioStation";
import { User } from "@/models/User";

export async function getAdminStats() {
  await connectDatabase();
  const [published, drafts, newInquiries, media, stations, users] = await Promise.all([
    Content.countDocuments({ status: "published" }), Content.countDocuments({ status: "draft" }), Inquiry.countDocuments({ status: "new" }), MediaAsset.countDocuments(), RadioStation.countDocuments({ active: true }), User.countDocuments({ status: "active" }),
  ]);
  return { published, drafts, newInquiries, media, stations, users };
}
