import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { MailIcon, MapPinIcon, PhoneIcon } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";
import { VoiceReporter } from "@/components/community/VoiceReporter";
import { ListenerPolls } from "@/components/polls/ListenerPolls";

export const metadata: Metadata = pageMetadata({
  title: "Contact Radio Pacis",
  description:
    "Contact Radio Pacis in Arua for news tips, programme requests, partnerships, advertising and general enquiries.",
  path: "/contact",
  keywords: [
    "Radio Pacis contact",
    "Radio Pacis Arua phone",
    "Radio Pacis WhatsApp",
  ],
});
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <>
      <PageHero
        eyebrow="Contact us"
        title="We want to hear from you."
        description="Have a story, question, song request or partnership idea? Start the conversation here."
      />
      <section className="content-section">
        <div className="container contact-layout">
          <div className="contact-details">
            <span className="eyebrow">Get in touch</span>
            <h2>We’re listening.</h2>
            <p>
              For information about Radio Pacis, our programming, projects,
              initiatives or ways to support us, our team will be happy to help.
            </p>
            <div className="contact-method">
              <span>
                <PhoneIcon />
              </span>
              <div>
                <small>Call us</small>
                <a href="tel:+256393273491">+256 393 273 491</a>
              </div>
            </div>
            <div className="contact-method">
              <span>
                <MailIcon />
              </span>
              <div>
                <small>Email us</small>
                <a href="mailto:info@radiopacis.org">info@radiopacis.org</a>
              </div>
            </div>
            <div className="contact-method" id="visit">
              <span>
                <MapPinIcon />
              </span>
              <div>
                <small>Visit us</small>
                <strong>2V8V+2Q7, Arua, Uganda</strong>
              </div>
            </div>
            <div className="studio-panel" id="studio-lines">
              <small>Studio conversation line</small>
              <strong>Call the main desk to be connected live</strong>
              <p>Available during interactive programmes.</p>
            </div>
          </div>
          <div className="form-card">
            <h2>Send us a message</h2>
            <p>Fields marked by the browser as required must be completed.</p>
            <ContactForm initialTopic={topic} />
          </div>
        </div>
      </section>
      <section className="content-section alt"><div className="container community-tools"><div id="voice-reporter"><VoiceReporter /></div><ListenerPolls /></div></section>
    </>
  );
}
