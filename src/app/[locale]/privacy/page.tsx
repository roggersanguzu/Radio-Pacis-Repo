import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Privacy Policy", description: "Radio Pacis privacy and personal-data policy.", path: "/privacy" });

export default function PrivacyPage() {
  return <main><section className="inner-hero"><div className="container"><span className="eyebrow light">Your information</span><h1>Privacy Policy</h1><p>How Radio Pacis collects, protects, and responsibly uses information shared through our digital services.</p></div></section><section className="section"><article className="container legal-content"><h2>Information we collect</h2><p>We collect information you intentionally provide through subscriptions, enquiries, adverts, sponsorships, and administration services, together with limited technical information needed to operate and secure the platform.</p><h2>How information is used</h2><p>Your information is used to deliver requested services, communicate application status, moderate submissions, protect platform integrity, and improve the listener experience. Radio Pacis does not sell personal information.</p><h2>Retention and your choices</h2><p>Records are retained only for operational, contractual, safeguarding, or legal requirements. You may request access, correction, or deletion by contacting info@radiopacis.org.</p></article></section></main>;
}
