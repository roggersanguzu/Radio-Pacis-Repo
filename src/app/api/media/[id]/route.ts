import { NextResponse } from "next/server";
import { mysqlReadMedia } from "@/lib/mysql-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function rangeFor(header: string | null, size: number) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return false;
  let start: number;
  let end: number;
  if (!match[1]) { const suffix = Number(match[2]); if (!suffix) return false; start = Math.max(0, size - suffix); end = size - 1; }
  else { start = Number(match[1]); end = match[2] ? Number(match[2]) : size - 1; }
  if (start >= size || end < start) return false;
  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const media = await mysqlReadMedia(id);
    if (!media) return NextResponse.json({ error: "Media not found." }, { status: 404 });
    const range = rangeFor(request.headers.get("range"), media.buffer.length);
    if (range === false) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${media.buffer.length}`, "Accept-Ranges": "bytes" } });
    const start = range?.start ?? 0;
    const end = range?.end ?? media.buffer.length - 1;
    const headers = new Headers({ "Content-Type": media.mimeType, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(media.filename || "media")}` });
    if (media.etag) headers.set("ETag", `"${media.etag}"`);
    if (range) headers.set("Content-Range", `bytes ${start}-${end}/${media.buffer.length}`);
    return new NextResponse(Uint8Array.from(media.buffer.subarray(start, end + 1)), { status: range ? 206 : 200, headers });
  } catch (error) {
    console.error("MySQL media read failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Media is temporarily unavailable." }, { status: 503 });
  }
}
