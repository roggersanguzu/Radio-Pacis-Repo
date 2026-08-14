import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Terms of Service", description: "Terms governing use of Radio Pacis digital services.", path: "/terms" });

export default function TermsPage() {
  return <main><section className="inner-hero"><div className="container"><span className="eyebrow light">Platform terms</span><h1>Terms of Service</h1><p>The conditions that support fair, safe, and responsible use of Radio Pacis digital services.</p></div></section><section className="section"><article className="container legal-content"><h2>Using the platform</h2><p>You must provide accurate information, respect applicable law and community standards, and avoid content that is deceptive, harmful, discriminatory, or infringes another person’s rights.</p><h2>Editorial review</h2><p>Submitted announcements, adverts, and community contributions remain subject to Radio Pacis editorial, safeguarding, scheduling, and broadcast policies. Submission does not guarantee approval or airtime.</p><h2>Service availability</h2><p>We work to keep services available and accurate, but live streams, schedules, and status services may occasionally change or be interrupted. Contact info@radiopacis.org for questions about these terms.</p></article></section></main>;
}
