import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createPendingComment, listApprovedComments } from "@/lib/mysql-comments";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.CONTENT_STORAGE !== "mysql") return NextResponse.json({ error: "Comments are not enabled." }, { status: 503 });
  try {
    return NextResponse.json({ items: await listApprovedComments((await params).id) });
  } catch (error) {
    console.error("Comment lookup failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Comments are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.CONTENT_STORAGE !== "mysql") return NextResponse.json({ error: "Comments are not enabled." }, { status: 503 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const comment = String(body.comment || "").trim();
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191 || comment.length < 3 || comment.length > 2000) {
      return NextResponse.json({ error: "Enter your name, a valid email, and a comment of 3 to 2,000 characters." }, { status: 400 });
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = createHash("sha256").update(`${process.env.SESSION_SECRET || ""}:${ip}`).digest("hex").slice(0, 32);
    const result = await createPendingComment({ contentId: (await params).id, name, email, comment, ipHash });
    if (result.kind === "not_found") return NextResponse.json({ error: "Published post not found." }, { status: 404 });
    if (result.kind === "rate_limited") return NextResponse.json({ error: "Please wait before submitting another comment." }, { status: 429 });
    return NextResponse.json({ ok: true, status: "pending", message: "Your comment was received and is awaiting review." }, { status: 202 });
  } catch (error) {
    console.error("Comment submission failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "The comment could not be submitted." }, { status: 503 });
  }
}
