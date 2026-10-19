import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Inquiry } from "@/models/Inquiry";
import { mysqlUpdateInquiry } from "@/lib/mysql-workflows";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { const auth = await requireApiSession("inquiries.manage"); if (auth.response) return auth.response; try { const { status, notes } = await request.json(); const id=(await params).id; const item=process.env.CONTENT_STORAGE === "mysql" ? await mysqlUpdateInquiry(id,{status,notes,assignedTo:auth.session!.id}) : (await connectDatabase(),await Inquiry.findByIdAndUpdate(id, { status, notes, assignedTo: auth.session!.id }, { returnDocument: "after", runValidators: true })); return item ? NextResponse.json(item) : NextResponse.json({ error: "Enquiry not found." },{status:404}); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update enquiry." }, { status: 400 }); } }
