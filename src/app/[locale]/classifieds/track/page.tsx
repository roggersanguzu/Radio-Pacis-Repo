import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { ClassifiedTracker } from "@/components/classified-tracker";
export const metadata:Metadata={title:"Track Your Advert",description:"Check the editorial and broadcast status of a Radio Pacis classified announcement."};
export default async function TrackClassifiedPage({searchParams}:{searchParams:Promise<{code?:string}>}){const{code}=await searchParams;return <><PageHero eyebrow="Advert tracking" title="Follow your announcement." description="Enter the tracking code from your submission receipt to see its current studio status."/><section className="content-section"><div className="container tracker-shell"><ClassifiedTracker initialCode={code}/></div></section></>}
