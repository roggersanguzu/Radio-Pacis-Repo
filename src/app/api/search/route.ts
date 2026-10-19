import { NextResponse } from "next/server";
import { mysqlSearchPublishedContent } from "@/lib/mysql-content";
import { connectDatabase } from "@/lib/mongodb";
import { Content } from "@/models/Content";
export async function GET(request: Request) { const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || ""; if (query.length < 2) return NextResponse.json({ items: [] }); try { if (process.env.CONTENT_STORAGE === "mysql") return NextResponse.json({ items: await mysqlSearchPublishedContent(query) }); await connectDatabase(); const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); const items = await Content.find({ status: "published", $or: [{ title: { $regex: escaped, $options: "i" } }, { excerpt: { $regex: escaped, $options: "i" } }, { category: { $regex: escaped, $options: "i" } }] }).select("title slug type category excerpt").limit(8).lean(); return NextResponse.json({ items }); } catch { return NextResponse.json({ items: [] }); } }
