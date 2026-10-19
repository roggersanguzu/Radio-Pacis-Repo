import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { DataLicensingRequest } from "@/models/DataLicensingRequest";
import { Announcement } from "@/models/Announcement";
import { DiasporaSponsorship } from "@/models/DiasporaSponsorship";
import { SyndicationLicense } from "@/models/SyndicationLicense";
import { CorporateCampaign } from "@/models/CorporateCampaign";
import { mysqlMonetizationOverview } from "@/lib/mysql-workflows";
export async function GET(){const auth=await requireApiSession();if(auth.response)return auth.response;if(auth.session!.role==="editor")return NextResponse.json({error:"Administrator access required."},{status:403});if(process.env.CONTENT_STORAGE==="mysql")return NextResponse.json(await mysqlMonetizationOverview());await connectDatabase();const channels=[{key:"data",label:"Language data requests",model:DataLicensingRequest,pending:["pending_review"],href:"/admin/data-requests"},{key:"announcements",label:"Announcements & greetings",model:Announcement,pending:["pending_review","payment_pending"],href:"/admin/announcements"},{key:"diaspora",label:"Diaspora sponsorships",model:DiasporaSponsorship,pending:["pending_payment"],href:"/admin/diaspora"},{key:"syndication",label:"Archive syndication",model:SyndicationLicense,pending:["pending_review","contract_pending"],href:"/admin/monetization-overview#syndication"},{key:"corporate",label:"Corporate campaigns",model:CorporateCampaign,pending:["pending_review","contract_pending"],href:"/admin/monetization-overview#corporate"}];const stats=await Promise.all(channels.map(async channel=>{const[total,pending,recent]=await Promise.all([channel.model.countDocuments(),channel.model.countDocuments({status:{$in:channel.pending}}),channel.model.find().sort({createdAt:-1}).limit(5).lean()]);return{key:channel.key,label:channel.label,href:channel.href,total,pending,recent}}));return NextResponse.json(stats)}
