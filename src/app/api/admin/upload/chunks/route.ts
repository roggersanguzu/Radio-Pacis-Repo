import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { mysqlAbortChunkedMediaUpload, mysqlCompleteChunkedMediaUpload, mysqlStartChunkedMediaUpload, mysqlWriteMediaUploadChunk } from "@/lib/mysql-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireApiSession(["content.manage", "media.manage"]);
  if (auth.response) return auth.response;
  try {
    const ownerId = auth.session!.id;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json() as Record<string, unknown>;
      const action = String(body.action || "");
      if (action === "start") {
        const upload = await mysqlStartChunkedMediaUpload({ ownerId, filename: String(body.filename || "podcast-audio"), mimeType: String(body.mimeType || ""), expectedBytes: Number(body.size) });
        return NextResponse.json(upload, { status: 201 });
      }
      if (action === "complete") {
        const upload = await mysqlCompleteChunkedMediaUpload({ uploadId: String(body.uploadId || ""), ownerId, contexts: ["admin-upload", "podcast"] });
        return NextResponse.json({ ...upload, resourceType: "audio", storage: "mysql" });
      }
      if (action === "abort") {
        await mysqlAbortChunkedMediaUpload(String(body.uploadId || ""), ownerId);
        return NextResponse.json({ ok: true });
      }
      return NextResponse.json({ error: "Invalid upload action." }, { status: 400 });
    }
    const form = await request.formData();
    const action = String(form.get("action") || "");
    const uploadId = String(form.get("uploadId") || "");
    const index = Number(form.get("index"));
    const chunk = form.get("chunk");
    if (action !== "chunk" || !(chunk instanceof File) || !chunk.size) return NextResponse.json({ error: "Upload chunk is missing." }, { status: 400 });
    await mysqlWriteMediaUploadChunk({ uploadId, ownerId, index, buffer: Buffer.from(await chunk.arrayBuffer()) });
    return NextResponse.json({ ok: true, index });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chunked upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
