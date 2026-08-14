import type { Metadata } from "next";
import { ReconnectionSubmissionForm } from "@/components/reconnection-submission-form";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Reconnections & Love Segments", description: "Request a carefully moderated Radio Pacis reconnection or relationship-recovery segment.", path: "/adverts/reconnect" });
export default function ReconnectPage() { return <main className="reconnection-page"><div className="container"><ReconnectionSubmissionForm/></div></main>; }
