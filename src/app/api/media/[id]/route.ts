import { NextResponse } from "next/server";
import { MYSQL_MEDIA_CHUNK_BYTES, mysqlReadChunkedMediaInfo, mysqlReadMedia, mysqlReadMediaChunks } from "@/lib/mysql-media";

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
    const chunked = await mysqlReadChunkedMediaInfo(id);
    if (chunked) {
      const range = rangeFor(request.headers.get("range"), chunked.bytes);
      if (range === false) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${chunked.bytes}`, "Accept-Ranges": "bytes" } });
      const start = range?.start ?? 0;
      const end = range?.end ?? chunked.bytes - 1;
      const firstIndex = Math.floor(start / MYSQL_MEDIA_CHUNK_BYTES);
      const lastIndex = Math.floor(end / MYSQL_MEDIA_CHUNK_BYTES);
      const chunks = await mysqlReadMediaChunks(chunked.id, firstIndex, lastIndex);
      if (chunks.length !== lastIndex - firstIndex + 1 || chunks.some((chunk, offset) => Number(chunk.chunk_index) !== firstIndex + offset)) return NextResponse.json({ error: "Media is incomplete." }, { status: 503 });
      let offset = 0;
      const stream = new ReadableStream<Uint8Array>({
        pull(controller) {
          try {
            if (offset >= chunks.length) { controller.close(); return; }
            const index = firstIndex + offset;
            const data = chunks[offset].chunk_data;
            const from = index === firstIndex ? start % MYSQL_MEDIA_CHUNK_BYTES : 0;
            const to = index === lastIndex ? end % MYSQL_MEDIA_CHUNK_BYTES + 1 : data.length;
            controller.enqueue(new Uint8Array(data.subarray(from, to)));
            offset++;
          } catch (error) { controller.error(error); }
        },
      });
      const headers = new Headers({ "Content-Type": chunked.mimeType, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(chunked.filename || "media")}` });
      if (chunked.etag) headers.set("ETag", `"${chunked.etag}"`);
      if (range) headers.set("Content-Range", `bytes ${start}-${end}/${chunked.bytes}`);
      return new Response(stream, { status: range ? 206 : 200, headers });
    }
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
