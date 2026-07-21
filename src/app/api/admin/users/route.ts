import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET() { const auth = await requireApiSession(true); if (auth.response) return auth.response; try { await connectDatabase(); return NextResponse.json(await User.find().sort({ createdAt: -1 }).lean()); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load users." }, { status: 503 }); } }
export async function POST(request: Request) { const auth = await requireApiSession(true); if (auth.response) return auth.response; try { await connectDatabase(); const { name, email, password, role } = await request.json(); if (!name || !email || !password || password.length < 10) return NextResponse.json({ error: "Name, email and a 10+ character password are required." }, { status: 400 }); const user = await User.create({ name, email, passwordHash: await hash(password, 12), role: role || "editor" }); return NextResponse.json({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create user." }, { status: 400 }); } }
