import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LiveSentimentMeter } from "@/components/reactions/live-sentiment-meter";
export const metadata:Metadata={title:"Live Listener Meter | Radio Pacis Studio",robots:{index:false,follow:false}};
export default async function StudioLiveMeter(){const session=await getSession();if(!session)redirect("/admin/login");return <LiveSentimentMeter/>}
