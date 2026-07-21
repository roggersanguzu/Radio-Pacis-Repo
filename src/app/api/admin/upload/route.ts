import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { configureCloudinary } from "@/lib/cloudinary";

export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    const form = await request.formData(); const file = form.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Choose an image smaller than 8MB." }, { status: 400 });
    if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Only image uploads are accepted." }, { status: 400 });
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const result = await configureCloudinary().uploader.upload(`data:${file.type};base64,${base64}`, { folder: "radio-pacis", resource_type: "image", transformation: [{ quality: "auto", fetch_format: "auto" }] });
    return NextResponse.json({ url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 503 }); }
}
