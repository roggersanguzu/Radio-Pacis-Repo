import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { Announcement } from "@/models/Announcement";
import { mysqlFindWorkflowByCode } from "@/lib/mysql-workflows";
export async function GET(request:Request){const code=new URL(request.url).searchParams.get("code")?.trim().toUpperCase()||"";if(!/^RP-ANNC-\d{4}$/.test(code))return NextResponse.json({error:"Enter a valid RP-ANNC reference code."},{status:400});const item=process.env.CONTENT_STORAGE==="mysql"?await mysqlFindWorkflowByCode("announcements",code):(await connectDatabase(),await Announcement.findOne({trackingCode:code}).select("trackingCode category stations deliveryMode preferredDate preferredSlot estimatedPriceUgx status scheduledAt airedAt editorialNotes createdAt").lean());return item?NextResponse.json(item):NextResponse.json({error:"No announcement matches that reference code."},{status:404})}
