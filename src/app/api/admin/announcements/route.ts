import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Announcement, announcementStatuses } from "@/models/Announcement";
import { mysqlListWorkflow, mysqlUpdateWorkflow } from "@/lib/mysql-workflows";

export async function GET() {
  const auth=await requireApiSession(); if(auth.response)return auth.response;
  if(process.env.CONTENT_STORAGE==="mysql")return NextResponse.json(await mysqlListWorkflow("announcements"));
  await connectDatabase(); return NextResponse.json(await Announcement.find().sort({createdAt:-1}).limit(250).lean());
}
export async function PATCH(request:Request) {
  const auth=await requireApiSession();if(auth.response)return auth.response;
  try {
    const body=await request.json() as Record<string,unknown>;const id=String(body.id||"");const status=String(body.status||"");
    if(!id||!announcementStatuses.includes(status as typeof announcementStatuses[number]))return NextResponse.json({error:"Invalid announcement workflow."},{status:400});
    const scheduledAt=body.scheduledAt?new Date(String(body.scheduledAt)):undefined;if(status==="scheduled"&&(!scheduledAt||Number.isNaN(scheduledAt.getTime())))return NextResponse.json({error:"Confirmed airtime is required for scheduled announcements."},{status:400});
    const update={status,scheduledAt,airedAt:status==="aired"?new Date():undefined,editorialNotes:String(body.editorialNotes||"").slice(0,2500),reviewedBy:{id:auth.session!.id,name:auth.session!.name}};
    const item=process.env.CONTENT_STORAGE==="mysql"?await mysqlUpdateWorkflow("announcements",id,update):(await connectDatabase(),await Announcement.findByIdAndUpdate(id,update,{returnDocument:"after",runValidators:true}));
    return item?NextResponse.json(item):NextResponse.json({error:"Announcement not found."},{status:404});
  } catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Update failed."},{status:400});}
}
