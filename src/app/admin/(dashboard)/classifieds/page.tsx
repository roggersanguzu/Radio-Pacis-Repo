import type { Metadata } from "next";
import { ClassifiedReviewQueue } from "@/components/admin/classified-review-queue";
export const metadata: Metadata = { title: "Classified Review" };
export default function ClassifiedsAdminPage(){return <ClassifiedReviewQueue/>}
